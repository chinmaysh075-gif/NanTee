import io
import os
from flask import Blueprint, request, jsonify, current_app, send_from_directory, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models.user import User
from ..models.order import Order
from ..models.product import Product
from ..models.payment import Payment
from ..models.custom_enquiry import CustomEnquiry
from ..models import db

admin_bp = Blueprint('admin', __name__)


def _admin_required():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    return bool(user and user.is_admin)


@admin_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def dashboard():
    if not _admin_required():
        return jsonify({'msg': 'Admin privilege required'}), 403
    total_revenue = db.session.query(db.func.sum(Order.final_amount_paise)).filter(
        Order.order_status != 'cancelled'
    ).scalar() or 0
    total_orders = Order.query.count()
    total_customers = User.query.filter_by(is_admin=False).count()
    total_products = Product.query.count()
    pending_orders = Order.query.filter_by(order_status='pending').count()
    successful_payments = Payment.query.filter_by(status='captured').count()
    total_enquiries = CustomEnquiry.query.count()
    new_enquiries = CustomEnquiry.query.filter_by(status='new').count()
    return jsonify({
        'total_revenue_paise': total_revenue,
        'total_orders': total_orders,
        'total_customers': total_customers,
        'total_products': total_products,
        'pending_orders': pending_orders,
        'successful_payments': successful_payments,
        'total_enquiries': total_enquiries,
        'new_enquiries': new_enquiries,
    }), 200


@admin_bp.route('/orders', methods=['GET'])
@jwt_required()
def list_orders():
    if not _admin_required():
        return jsonify({'msg': 'Admin privilege required'}), 403
    orders = Order.query.order_by(Order.created_at.desc()).all()
    return jsonify([o.to_dict(include_items=True) for o in orders]), 200


@admin_bp.route('/orders/<int:order_id>', methods=['GET'])
@jwt_required()
def get_order_detail(order_id):
    if not _admin_required():
        return jsonify({'msg': 'Admin privilege required'}), 403
    order = Order.query.get_or_404(order_id)
    data = order.to_dict(include_items=True)
    if order.payment:
        data['payment'] = order.payment.to_dict()
    if order.user:
        data['user'] = order.user.to_dict()
    return jsonify(data), 200


@admin_bp.route('/orders/<int:order_id>', methods=['PATCH'])
@jwt_required()
def update_order(order_id):
    if not _admin_required():
        return jsonify({'msg': 'Admin privilege required'}), 403
    order = Order.query.get_or_404(order_id)
    data = request.get_json(silent=True) or {}
    if 'order_status' in data:
        order.order_status = data['order_status']
    if 'payment_status' in data:
        order.payment_status = data['payment_status']
    db.session.commit()
    return jsonify(order.to_dict(include_items=True)), 200


@admin_bp.route('/products', methods=['GET'])
@jwt_required()
def list_products():
    if not _admin_required():
        return jsonify({'msg': 'Admin privilege required'}), 403
    products = Product.query.order_by(Product.id.asc()).all()
    return jsonify([p.to_dict(include_variants=True, include_images=True) for p in products]), 200


@admin_bp.route('/custom-enquiries', methods=['GET'])
@jwt_required()
def list_custom_enquiries():
    if not _admin_required():
        return jsonify({'msg': 'Admin privilege required'}), 403
    enquiries = CustomEnquiry.query.order_by(CustomEnquiry.created_at.desc()).all()
    return jsonify([e.to_dict() for e in enquiries]), 200


@admin_bp.route('/custom-enquiries/<int:enquiry_id>', methods=['PATCH'])
@jwt_required()
def update_custom_enquiry(enquiry_id):
    if not _admin_required():
        return jsonify({'msg': 'Admin privilege required'}), 403
    enquiry = CustomEnquiry.query.get_or_404(enquiry_id)
    data = request.get_json(silent=True) or {}
    if 'status' in data:
        enquiry.status = data['status']
    if 'admin_notes' in data:
        enquiry.admin_notes = data['admin_notes']
    db.session.commit()
    return jsonify(enquiry.to_dict()), 200


@admin_bp.route('/uploads/<path:filename>', methods=['GET'])
def get_uploaded_file(filename):
    upload_dir = current_app.config['UPLOAD_FOLDER']
    file_path = os.path.join(upload_dir, filename)
    if os.path.exists(file_path):
        return send_from_directory(upload_dir, filename)
    enquiry = CustomEnquiry.query.filter_by(artwork_stored_name=filename).first()
    if enquiry and enquiry.artwork_data:
        return send_file(
            io.BytesIO(enquiry.artwork_data),
            mimetype=enquiry.artwork_mime or 'application/octet-stream',
            download_name=enquiry.artwork_filename or filename,
        )
    return jsonify({'msg': 'File not found'}), 404
