import mimetypes
import os
import uuid
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from ..models.custom_enquiry import CustomEnquiry
from ..models import db
from .orders import clean_indian_phone

custom_bp = Blueprint('custom', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'pdf'}


def _allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@custom_bp.route('/', methods=['POST'])
@custom_bp.route('', methods=['POST'])
def create_custom_enquiry():
    if request.content_type and 'multipart/form-data' in request.content_type:
        form = request.form
        file = request.files.get('artwork')
    else:
        form = request.get_json(silent=True) or {}
        file = None

    name = (form.get('name') or '').strip()
    whatsapp_raw = form.get('whatsapp') or form.get('phone') or ''
    whatsapp = clean_indian_phone(whatsapp_raw)
    size = (form.get('size') or '').strip()
    colour = (form.get('colour') or form.get('color') or '').strip()
    placement = (form.get('placement') or '').strip()
    brief = (form.get('brief') or '').strip()

    try:
        quantity = int(form.get('quantity') or form.get('qty') or 1)
    except (TypeError, ValueError):
        quantity = 0

    if not name or not whatsapp or not size or not colour or quantity < 1 or not brief:
        return jsonify({
            'msg': 'Please fill in your name, valid 10-digit WhatsApp number, size, colour, quantity, and print brief.'
        }), 400

    artwork_filename = None
    artwork_stored_name = None
    artwork_mime = None
    artwork_data = None

    if file and file.filename:
        if not _allowed_file(file.filename):
            return jsonify({'msg': 'Artwork must be a PNG, JPG, or PDF file.'}), 400
        original_name = secure_filename(file.filename)
        unique_name = f"{uuid.uuid4().hex[:12]}_{original_name}"
        raw_bytes = file.read()
        artwork_filename = original_name
        artwork_stored_name = unique_name
        artwork_mime = file.mimetype or mimetypes.guess_type(original_name)[0] or 'application/octet-stream'
        artwork_data = raw_bytes

        try:
            upload_dir = current_app.config['UPLOAD_FOLDER']
            os.makedirs(upload_dir, exist_ok=True)
            with open(os.path.join(upload_dir, unique_name), 'wb') as out:
                out.write(raw_bytes)
        except OSError:
            # Serverless environments may not persist local disk; DB binary column stores the file
            pass

    enquiry_ref = 'NTC' + uuid.uuid4().hex.upper()[:5]

    enquiry = CustomEnquiry(
        enquiry_ref=enquiry_ref,
        name=name,
        whatsapp=f'+91{whatsapp}',
        size=size,
        colour=colour,
        quantity=quantity,
        placement=placement or None,
        brief=brief,
        artwork_filename=artwork_filename,
        artwork_stored_name=artwork_stored_name,
        artwork_mime=artwork_mime,
        artwork_data=artwork_data,
        status='new',
    )
    db.session.add(enquiry)
    db.session.commit()

    return jsonify(enquiry.to_dict()), 201
