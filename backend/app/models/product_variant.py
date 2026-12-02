from datetime import datetime
from . import db

class ProductVariant(db.Model):
    __tablename__ = 'product_variants'
    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    size = db.Column(db.String(10), nullable=False)  # S, M, L, XL, XXL
    colour = db.Column(db.String(30), nullable=False)  # colour name
    stock = db.Column(db.Integer, default=0)
    price_paise = db.Column(db.Integer, nullable=False)  # can differ per variant
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'product_id': self.product_id,
            'size': self.size,
            'colour': self.colour,
            'stock': self.stock,
            'price_paise': self.price_paise,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
        }
