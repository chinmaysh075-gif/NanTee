import uuid
import razorpay
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models.order import Order
from ..models.order_item import OrderItem
from ..models.payment import Payment
from ..models import db
from .orders import clean_indian_phone, prepare_order_items

payments_bp = Blueprint('payments', __name__)


def _razorpay_client():
    key_id = current_app.config.get('RAZORPAY_KEY_ID')
    key_secret = current_app.config.get('RAZORPAY_KEY_SECRET')
    if not key_id or not key_secret:
        return None
    return razorpay.Client(auth=(key_id, key_secret))


@payments_bp.route('/create-order', methods=['POST'])
@jwt_required(optional=True)
def create_payment_order():
    client = _razorpay_client()
    if not client:
        return jsonify({
            'msg': 'Razorpay test keys are not configured on the server. Please use UPI or Cash on Delivery.'
        }), 400

    identity = get_jwt_identity()
    user_id = int(identity) if identity else None

    data = request.get_json(silent=True) or {}
    order_items, total, err = prepare_order_items(data.get('items', []))
    if err:
        return jsonify({'msg': err}), 400

    customer_name = (data.get('customer_name') or data.get('full_name') or '').strip()
    customer_phone = clean_indian_phone(data.get('customer_phone') or data.get('phone') or data.get('mobile') or '')
    customer_email = (data.get('customer_email') or data.get('email') or '').strip() or None
    delivery_address = (data.get('delivery_address') or data.get('address') or '').strip()
    production_preference = (data.get('production_preference') or 'Ready stock if available').strip()

    shipping = int(data.get('shipping_paise', 0))
    discount = int(data.get('discount_paise', 0))
    final_amount = max(0, total + shipping - discount)
    order_uuid = str(uuid.uuid4())
    order_ref = 'NT' + order_uuid.replace('-', '').upper()[:6]

    try:
        razorpay_order = client.order.create({
            'amount': final_amount,
            'currency': 'INR',
            'receipt': order_uuid,
            'payment_capture': 1,
        })
    except Exception as exc:
        return jsonify({'msg': f'Failed to create Razorpay order: {str(exc)}'}), 502

    order = Order(
        order_uuid=order_uuid,
        order_ref=order_ref,
        user_id=user_id,
        customer_name=customer_name or None,
        customer_phone=f'+91{customer_phone}' if customer_phone else None,
        customer_email=customer_email,
        delivery_address=delivery_address or None,
        production_preference=production_preference,
        payment_method='RAZORPAY',
        total_paise=total,
        shipping_paise=shipping,
        discount_paise=discount,
        final_amount_paise=final_amount,
        payment_status='pending',
        order_status='pending',
        razorpay_order_id=razorpay_order['id'],
    )
    db.session.add(order)
    db.session.flush()

    for oi in order_items:
        db.session.add(OrderItem(
            order_id=order.id,
            product_id=oi['product_id'],
            variant_id=oi['variant'].id,
            product_name_snapshot=oi['variant'].product.name if oi['variant'].product else None,
            fit_snapshot=oi['variant'].product.fit if oi['variant'].product else None,
            size_snapshot=oi['variant'].size,
            colour_snapshot=oi['variant'].colour,
            quantity=oi['quantity'],
            price_paise=oi['price_paise'],
        ))

    db.session.add(Payment(
        order_id=order.id,
        razorpay_order_id=razorpay_order['id'],
        amount_paise=order.final_amount_paise,
        status='created',
    ))
    db.session.commit()

    return jsonify({
        'order_id': order.id,
        'order_uuid': order.order_uuid,
        'order_ref': order.order_ref,
        'razorpay_order_id': razorpay_order['id'],
        'razorpay_key_id': current_app.config.get('RAZORPAY_KEY_ID'),
        'amount_paise': order.final_amount_paise,
    }), 201


@payments_bp.route('/verify', methods=['POST'])
def verify_payment():
    client = _razorpay_client()
    if not client:
        return jsonify({'msg': 'Razorpay is not configured'}), 400

    data = request.get_json(silent=True) or {}
    razorpay_payment_id = data.get('razorpay_payment_id')
    razorpay_order_id = data.get('razorpay_order_id')
    razorpay_signature = data.get('razorpay_signature')
    if not (razorpay_payment_id and razorpay_order_id and razorpay_signature):
        return jsonify({'msg': 'Missing payment verification fields'}), 400

    try:
        client.utility.verify_payment_signature({
            'razorpay_order_id': razorpay_order_id,
            'razorpay_payment_id': razorpay_payment_id,
            'razorpay_signature': razorpay_signature,
        })
    except razorpay.errors.SignatureVerificationError:
        return jsonify({'msg': 'Signature verification failed'}), 400

    order = Order.query.filter_by(razorpay_order_id=razorpay_order_id).first()
    if not order:
        return jsonify({'msg': 'Order not found'}), 404
    payment = Payment.query.filter_by(order_id=order.id).first()
    if not payment:
        return jsonify({'msg': 'Payment record not found'}), 404

    if order.payment_status != 'paid':
        for item in order.items:
            if item.variant:
                item.variant.stock = max(0, item.variant.stock - item.quantity)
                if item.variant.product:
                    item.variant.product.stock = max(0, (item.variant.product.stock or 0) - item.quantity)

    order.payment_status = 'paid'
    order.order_status = 'confirmed'
    order.razorpay_payment_id = razorpay_payment_id
    payment.razorpay_payment_id = razorpay_payment_id
    payment.razorpay_signature = razorpay_signature
    payment.status = 'captured'
    db.session.commit()

    return jsonify({
        'msg': 'Payment verified',
        'order_uuid': order.order_uuid,
        'order_ref': order.order_ref,
    }), 200
