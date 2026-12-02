from datetime import datetime
from . import db


class Order(db.Model):
    __tablename__ = 'orders'
    id = db.Column(db.Integer, primary_key=True)
    order_uuid = db.Column(db.String(36), unique=True, nullable=False)
    order_ref = db.Column(db.String(20), nullable=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    customer_name = db.Column(db.String(120), nullable=True)
    customer_phone = db.Column(db.String(20), nullable=True)
    customer_email = db.Column(db.String(120), nullable=True)
    delivery_address = db.Column(db.Text, nullable=True)
    production_preference = db.Column(db.String(80), nullable=True)
    payment_method = db.Column(db.String(30), default='UPI')  # UPI, COD, RAZORPAY
    total_paise = db.Column(db.Integer, nullable=False)
    shipping_paise = db.Column(db.Integer, default=0)
    discount_paise = db.Column(db.Integer, default=0)
    final_amount_paise = db.Column(db.Integer, nullable=False)
    payment_status = db.Column(db.String(30), default='pending')  # pending, verification_pending, paid, failed
    order_status = db.Column(db.String(30), default='pending')  # pending, confirmed, processing, shipped, delivered, cancelled, refunded
    razorpay_order_id = db.Column(db.String(100), nullable=True)
    razorpay_payment_id = db.Column(db.String(100), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('orders', lazy=True))
    items = db.relationship('OrderItem', backref='order', lazy=True, cascade='all, delete-orphan')
    payment = db.relationship('Payment', uselist=False, backref='order', cascade='all, delete-orphan')

    def to_dict(self, include_items=False):
        data = {
            'id': self.id,
            'order_uuid': self.order_uuid,
            'order_ref': self.order_ref or f'NT{str(self.id).zfill(5)}',
            'user_id': self.user_id,
            'customer_name': self.customer_name,
            'customer_phone': self.customer_phone,
            'customer_email': self.customer_email,
            'delivery_address': self.delivery_address,
            'production_preference': self.production_preference,
            'payment_method': self.payment_method,
            'total_paise': self.total_paise,
            'shipping_paise': self.shipping_paise,
            'discount_paise': self.discount_paise,
            'final_amount_paise': self.final_amount_paise,
            'payment_status': self.payment_status,
            'order_status': self.order_status,
            'razorpay_order_id': self.razorpay_order_id,
            'razorpay_payment_id': self.razorpay_payment_id,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
        }
        if include_items:
            data['items'] = [item.to_dict() for item in self.items]
        return data
