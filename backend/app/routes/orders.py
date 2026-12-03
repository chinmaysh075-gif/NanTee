import re
import uuid
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models.order import Order
from ..models.order_item import OrderItem
from ..models.product_variant import ProductVariant
from ..models.user import User
from ..models import db

orders_bp = Blueprint('orders', __name__)


def clean_indian_phone(value):
    digits = re.sub(r'[^\d]', '', value or '')
    if len(digits) == 12 and digits.startswith('91'):
        digits = digits[2:]
    if len(digits) == 11 and digits.startswith('0'):
        digits = digits[1:]
    return digits if re.match(r'^[6-9]\d{9}$', digits) else None


def prepare_order_items(items):
    if not items or not isinstance(items, list):
        return None, 0, 'No items provided'
    total = 0
    order_items = []
    for it in items:
        variant_id = it.get('variant_id')
        quantity = int(it.get('quantity', 1))
        if quantity < 1:
            return None, 0, 'Quantity must be at least 1'
        variant = ProductVariant.query.get(variant_id)
        if not variant:
            return None, 0, f'Variant {variant_id} not found'
        if variant.stock < quantity:
            return None, 0, f'Insufficient stock for {variant.product.name} ({variant.size}, {variant.colour})'
        line_price = variant.price_paise * quantity
        total += line_price
        order_items.append({
            'product_id': variant.product_id,
            'variant': variant,
            'quantity': quantity,
            'price_paise': variant.price_paise,
        })
    return order_items, total, None


@orders_bp.route('/', methods=['POST'])
@orders_bp.route('', methods=['POST'])
@jwt_required(optional=True)
def create_order():
    identity = get_jwt_identity()
    user_id = int(identity) if identity else None

    data = request.get_json(silent=True) or {}
    customer_name = (data.get('customer_name') or data.get('full_name') or '').strip()
    raw_phone = data.get('customer_phone') or data.get('phone') or data.get('mobile') or ''
    customer_phone = clean_indian_phone(raw_phone)
    customer_email = (data.get('customer_email') or data.get('email') or '').strip() or None
    delivery_address = (data.get('delivery_address') or data.get('address') or '').strip()
    production_preference = (data.get('production_preference') or 'Ready stock if available').strip()
    payment_method = (data.get('payment_method') or 'UPI').strip().upper()

    if not customer_name:
        return jsonify({'msg': 'Full name is required'}), 400
    if not customer_phone:
        return jsonify({'msg': 'Please enter a valid 10-digit Indian mobile number'}), 400
    if len(delivery_address) < 10:
        return jsonify({'msg': 'Please enter your complete delivery address'}), 400

    order_items, total, err = prepare_order_items(data.get('items', []))
    if err:
        return jsonify({'msg': err}), 400

    shipping = int(data.get('shipping_paise', 0))
    discount = int(data.get('discount_paise', 0))
    final_amount = max(0, total + shipping - discount)
    order_uuid = str(uuid.uuid4())
    order_ref = 'NT' + order_uuid.replace('-', '').upper()[:6]

    order = Order(
        order_uuid=order_uuid,
        order_ref=order_ref,
        user_id=user_id,
        customer_name=customer_name,
        customer_phone=f'+91{customer_phone}',
        customer_email=customer_email,
        delivery_address=delivery_address,
        production_preference=production_preference,
        payment_method=payment_method,
        total_paise=total,
        shipping_paise=shipping,
        discount_paise=discount,
        final_amount_paise=final_amount,
        payment_status='pending',
        order_status='pending' if payment_method != 'COD' else 'confirmed',
    )
    db.session.add(order)
    db.session.flush()

    for it in order_items:
        oi = OrderItem(
            order_id=order.id,
            product_id=it['product_id'],
            variant_id=it['variant'].id,
            product_name_snapshot=it['variant'].product.name if it['variant'].product else None,
            fit_snapshot=it['variant'].product.fit if it['variant'].product else None,
            size_snapshot=it['variant'].size,
            colour_snapshot=it['variant'].colour,
            quantity=it['quantity'],
            price_paise=it['price_paise'],
        )
        db.session.add(oi)
        it['variant'].stock -= it['quantity']
        if it['variant'].product:
            it['variant'].product.stock = max(0, (it['variant'].product.stock or 0) - it['quantity'])

    db.session.commit()
    return jsonify(order.to_dict(include_items=True)), 201


@orders_bp.route('/<string:order_uuid>/upi-submitted', methods=['POST'])
def mark_upi_submitted(order_uuid):
    order = Order.query.filter_by(order_uuid=order_uuid).first_or_404()
    if order.payment_status == 'pending':
        order.payment_status = 'verification_pending'
        db.session.commit()
    return jsonify(order.to_dict(include_items=True)), 200


@orders_bp.route('/my-orders', methods=['GET'])
@jwt_required()
def my_orders():
    user_id = int(get_jwt_identity())
    orders = Order.query.filter_by(user_id=user_id).order_by(Order.created_at.desc()).all()
    return jsonify([o.to_dict(include_items=True) for o in orders]), 200


@orders_bp.route('/<int:order_id>', methods=['GET'])
@jwt_required()
def get_order(order_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    order = Order.query.get_or_404(order_id)
    if order.user_id != user_id and not (user and user.is_admin):
        return jsonify({'msg': 'Access denied'}), 403
    return jsonify(order.to_dict(include_items=True)), 200
