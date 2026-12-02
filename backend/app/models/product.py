from datetime import datetime
from . import db


class Product(db.Model):
    __tablename__ = 'products'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    price_paise = db.Column(db.Integer, nullable=False)  # price in paise
    fit = db.Column(db.String(50), nullable=False)  # Oversized, Regular, etc.
    fabric = db.Column(db.String(100), nullable=True)
    tag = db.Column(db.String(40), nullable=True)
    print_text = db.Column(db.String(120), nullable=True)
    category_id = db.Column(db.Integer, db.ForeignKey('categories.id'), nullable=True)
    rating = db.Column(db.Float, default=0.0)
    stock = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    category = db.relationship('Category', backref=db.backref('products', lazy=True))
    images = db.relationship('ProductImage', backref='product', lazy=True, cascade='all, delete-orphan')
    variants = db.relationship('ProductVariant', backref='product', lazy=True, cascade='all, delete-orphan')

    def to_dict(self, include_variants=False, include_images=False):
        data = {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'price_paise': self.price_paise,
            'fit': self.fit,
            'fabric': self.fabric,
            'tag': self.tag,
            'print_text': self.print_text,
            'category_id': self.category_id,
            'category_name': self.category.name if self.category else None,
            'rating': self.rating,
            'stock': self.stock,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
        }
        if include_images:
            data['images'] = [img.to_dict() for img in self.images]
        if include_variants:
            data['variants'] = [var.to_dict() for var in self.variants]
        return data
