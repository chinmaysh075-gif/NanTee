from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from ..models.user import User
from ..models import db

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) or {}
    full_name = (data.get('full_name') or data.get('name') or '').strip()
    email = (data.get('email') or '').strip().lower()
    mobile = (data.get('mobile') or data.get('phone') or '').strip() or None
    password = data.get('password') or ''

    if not full_name or not email or not password:
        return jsonify({'msg': 'Full name, email, and password are required'}), 400
    if len(password) < 6:
        return jsonify({'msg': 'Password must be at least 6 characters'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'msg': 'An account with this email already exists'}), 409
    if mobile and User.query.filter_by(mobile=mobile).first():
        return jsonify({'msg': 'An account with this mobile number already exists'}), 409

    user = User(
        full_name=full_name,
        email=email,
        mobile=mobile,
    )
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    access_token = create_access_token(identity=str(user.id))
    return jsonify({'access_token': access_token, 'user': user.to_dict()}), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    identifier = (data.get('identifier') or data.get('email') or data.get('mobile') or '').strip()
    password = data.get('password') or ''

    if not identifier or not password:
        return jsonify({'msg': 'Email/mobile and password are required'}), 400

    user = User.query.filter(
        (User.email == identifier.lower()) | (User.mobile == identifier)
    ).first()

    if not user or not user.check_password(password):
        return jsonify({'msg': 'Invalid credentials'}), 401

    access_token = create_access_token(identity=str(user.id))
    return jsonify({'access_token': access_token, 'user': user.to_dict()}), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({'msg': 'User not found'}), 404
    return jsonify(user.to_dict()), 200


@auth_bp.route('/me', methods=['PUT'])
@jwt_required()
def update_me():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({'msg': 'User not found'}), 404

    data = request.get_json(silent=True) or {}
    if 'full_name' in data and data['full_name'].strip():
        user.full_name = data['full_name'].strip()
    if 'mobile' in data:
        new_mobile = (data['mobile'] or '').strip() or None
        if new_mobile and new_mobile != user.mobile:
            existing = User.query.filter_by(mobile=new_mobile).first()
            if existing and existing.id != user.id:
                return jsonify({'msg': 'Mobile number already in use'}), 409
        user.mobile = new_mobile

    db.session.commit()
    return jsonify(user.to_dict()), 200
