from datetime import datetime
from . import db


class CustomEnquiry(db.Model):
    __tablename__ = 'custom_enquiries'

    id = db.Column(db.Integer, primary_key=True)
    enquiry_ref = db.Column(db.String(20), unique=True, nullable=False)
    name = db.Column(db.String(120), nullable=False)
    whatsapp = db.Column(db.String(20), nullable=False)
    size = db.Column(db.String(10), nullable=False)
    colour = db.Column(db.String(60), nullable=False)
    quantity = db.Column(db.Integer, nullable=False, default=1)
    placement = db.Column(db.String(120), nullable=True)
    brief = db.Column(db.Text, nullable=False)
    artwork_filename = db.Column(db.String(255), nullable=True)
    artwork_stored_name = db.Column(db.String(255), nullable=True)
    artwork_mime = db.Column(db.String(120), nullable=True)
    artwork_data = db.Column(db.LargeBinary, nullable=True)
    status = db.Column(db.String(30), nullable=False, default='new')
    admin_notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'enquiry_ref': self.enquiry_ref,
            'name': self.name,
            'whatsapp': self.whatsapp,
            'size': self.size,
            'colour': self.colour,
            'quantity': self.quantity,
            'placement': self.placement,
            'brief': self.brief,
            'artwork_filename': self.artwork_filename,
            'artwork_url': f'/api/admin/uploads/{self.artwork_stored_name}' if self.artwork_stored_name else None,
            'status': self.status,
            'admin_notes': self.admin_notes,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
        }
