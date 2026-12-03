from datetime import datetime
from . import db


class ProductImage(db.Model):
    __tablename__ = 'product_images'
    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    image_url = db.Column(db.String(500), nullable=False)
    stored_name = db.Column(db.String(255), nullable=True)
    image_mime = db.Column(db.String(120), nullable=True)
    image_data = db.Column(db.LargeBinary, nullable=True)
    is_primary = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'product_id': self.product_id,
            'image_url': self.image_url,
            'stored_name': self.stored_name,
            'is_primary': self.is_primary,
        }
