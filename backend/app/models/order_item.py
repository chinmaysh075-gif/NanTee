from datetime import datetime
from . import db


class OrderItem(db.Model):
    __tablename__ = 'order_items'
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey('orders.id'), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    variant_id = db.Column(db.Integer, db.ForeignKey('product_variants.id'), nullable=True)
    quantity = db.Column(db.Integer, nullable=False)
    price_paise = db.Column(db.Integer, nullable=False)  # price per unit at time of order
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    product = db.relationship('Product')
    variant = db.relationship('ProductVariant')

    def to_dict(self):
        return {
            'id': self.id,
            'order_id': self.order_id,
            'product_id': self.product_id,
            'product_name': self.product.name if self.product else None,
            'fit': self.product.fit if self.product else None,
            'variant_id': self.variant_id,
            'size': self.variant.size if self.variant else None,
            'colour': self.variant.colour if self.variant else None,
            'quantity': self.quantity,
            'price_paise': self.price_paise,
            'created_at': self.created_at.isoformat(),
        }
