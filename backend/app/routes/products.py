import io
import mimetypes
import os
import uuid
from flask import Blueprint, request, jsonify, current_app, send_from_directory, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from ..models.product import Product
from ..models.product_variant import ProductVariant
from ..models.product_image import ProductImage
from ..models.category import Category
from ..models.order_item import OrderItem
from ..models.user import User
from ..models import db

products_bp = Blueprint('products', __name__)

ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp', 'gif'}


def _allowed_image(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_IMAGE_EXTENSIONS


def _require_admin():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    return bool(user and user.is_admin)


@products_bp.route('/categories', methods=['GET'])
def list_categories():
    categories = Category.query.order_by(Category.name.asc()).all()
    return jsonify([c.to_dict() for c in categories]), 200


@products_bp.route('/images/<path:filename>', methods=['GET'])
def get_product_image_file(filename):
    upload_dir = os.path.join(current_app.config['UPLOAD_FOLDER'], 'products')
    file_path = os.path.join(upload_dir, filename)
    if os.path.exists(file_path):
        return send_from_directory(upload_dir, filename)
    image = ProductImage.query.filter_by(stored_name=filename).first()
    if image and image.image_data:
        return send_file(
            io.BytesIO(image.image_data),
            mimetype=image.image_mime or 'image/jpeg',
            download_name=filename,
        )
    return jsonify({'msg': 'Image not found'}), 404


@products_bp.route('/', methods=['GET'])
@products_bp.route('', methods=['GET'])
def list_products():
    query = Product.query
    fit = request.args.get('fit')
    if fit and fit.lower() != 'all':
        query = query.filter(Product.fit.ilike(f"%{fit}%"))
    category_id = request.args.get('category_id', type=int)
    if category_id:
        query = query.filter(Product.category_id == category_id)
    price_min = request.args.get('price_min', type=int)
    price_max = request.args.get('price_max', type=int)
    if price_min is not None:
        query = query.filter(Product.price_paise >= price_min)
    if price_max is not None:
        query = query.filter(Product.price_paise <= price_max)
    search = request.args.get('search')
    if search:
        pattern = f"%{search}%"
        query = query.filter(Product.name.ilike(pattern) | Product.description.ilike(pattern))

    sort = request.args.get('sort')
    if sort == 'price_asc':
        query = query.order_by(Product.price_paise.asc())
    elif sort == 'price_desc':
        query = query.order_by(Product.price_paise.desc())
    elif sort == 'new':
        query = query.order_by(Product.created_at.desc())
    elif sort == 'bestseller':
        query = query.order_by(Product.stock.desc())
    else:
        query = query.order_by(Product.id.asc())

    products = query.all()
    return jsonify([p.to_dict(include_variants=True, include_images=True) for p in products]), 200


@products_bp.route('/<int:product_id>', methods=['GET'])
def get_product(product_id):
    product = Product.query.get_or_404(product_id)
    return jsonify(product.to_dict(include_variants=True, include_images=True)), 200


@products_bp.route('/', methods=['POST'])
@products_bp.route('', methods=['POST'])
@jwt_required()
def create_product():
    if not _require_admin():
        return jsonify({'msg': 'Admin privilege required'}), 403

    data = request.get_json(silent=True) or {}
    required = ['name', 'price_paise', 'fit']
    if not all(k in data and data[k] not in (None, '') for k in required):
        return jsonify({'msg': 'Name, price_paise, and fit are required'}), 400

    category_id = data.get('category_id') or None
    if category_id is not None:
        if not Category.query.get(category_id):
            return jsonify({'msg': 'Invalid category'}), 400

    variants_data = data.get('variants', [])
    total_stock = sum(int(v.get('stock', 0)) for v in variants_data) if variants_data else int(data.get('stock', 0))

    product = Product(
        name=data['name'].strip(),
        description=data.get('description'),
        price_paise=int(data['price_paise']),
        fit=data['fit'].strip(),
        fabric=data.get('fabric'),
        tag=data.get('tag'),
        print_text=data.get('print_text'),
        category_id=category_id,
        rating=float(data.get('rating', 0.0)),
        stock=total_stock,
    )
    db.session.add(product)
    db.session.flush()

    for var in variants_data:
        variant = ProductVariant(
            product_id=product.id,
            size=var['size'],
            colour=var['colour'],
            stock=int(var.get('stock', 0)),
            price_paise=int(var.get('price_paise', product.price_paise)),
        )
        db.session.add(variant)

    for idx, img in enumerate(data.get('images', [])):
        url = img.get('url') or img.get('image_url')
        if url:
            image = ProductImage(
                product_id=product.id,
                image_url=url,
                is_primary=bool(img.get('is_primary', idx == 0)),
            )
            db.session.add(image)

    db.session.commit()
    return jsonify(product.to_dict(include_variants=True, include_images=True)), 201


@products_bp.route('/<int:product_id>', methods=['PUT'])
@jwt_required()
def update_product(product_id):
    if not _require_admin():
        return jsonify({'msg': 'Admin privilege required'}), 403

    product = Product.query.get_or_404(product_id)
    data = request.get_json(silent=True) or {}

    for field in ['name', 'description', 'price_paise', 'fit', 'fabric', 'tag', 'print_text', 'category_id', 'rating', 'stock']:
        if field in data:
            val = data[field]
            if field == 'category_id' and not val:
                val = None
            setattr(product, field, val)

    if 'variants' in data and isinstance(data['variants'], list):
        existing_variants = {(v.size, v.colour): v for v in product.variants}
        keep_keys = set()
        for var in data['variants']:
            key = (var['size'], var['colour'])
            keep_keys.add(key)
            if key in existing_variants:
                existing = existing_variants[key]
                existing.stock = int(var.get('stock', 0))
                existing.price_paise = int(var.get('price_paise', product.price_paise))
            else:
                db.session.add(ProductVariant(
                    product_id=product.id,
                    size=var['size'],
                    colour=var['colour'],
                    stock=int(var.get('stock', 0)),
                    price_paise=int(var.get('price_paise', product.price_paise)),
                ))
        for key, var_obj in existing_variants.items():
            if key not in keep_keys:
                referenced = OrderItem.query.filter_by(variant_id=var_obj.id).first()
                if not referenced:
                    db.session.delete(var_obj)
                else:
                    var_obj.stock = 0

        product.stock = sum(int(v.get('stock', 0)) for v in data['variants'])

    if 'images' in data and isinstance(data['images'], list):
        ProductImage.query.filter_by(product_id=product.id).delete()
        for idx, img in enumerate(data['images']):
            url = img.get('url') or img.get('image_url')
            if url:
                db.session.add(ProductImage(
                    product_id=product.id,
                    image_url=url,
                    is_primary=bool(img.get('is_primary', idx == 0)),
                ))

    db.session.commit()
    return jsonify(product.to_dict(include_variants=True, include_images=True)), 200


@products_bp.route('/<int:product_id>/images', methods=['POST'])
@jwt_required()
def upload_product_images(product_id):
    if not _require_admin():
        return jsonify({'msg': 'Admin privilege required'}), 403

    product = Product.query.get_or_404(product_id)
    has_primary = any(img.is_primary for img in product.images)

    if request.content_type and 'multipart/form-data' in request.content_type:
        files = request.files.getlist('photos') or request.files.getlist('images') or request.files.getlist('file')
        if not files:
            return jsonify({'msg': 'No image files provided'}), 400

        upload_dir = os.path.join(current_app.config['UPLOAD_FOLDER'], 'products')
        for file in files:
            if not file or not file.filename:
                continue
            if not _allowed_image(file.filename):
                return jsonify({'msg': f'Unsupported image format for {file.filename}. Use PNG, JPG, WEBP, or GIF.'}), 400

            safe_name = secure_filename(file.filename)
            stored_name = f"{product.id}_{uuid.uuid4().hex[:10]}_{safe_name}"
            raw_bytes = file.read()
            mime = file.mimetype or mimetypes.guess_type(safe_name)[0] or 'image/jpeg'

            try:
                os.makedirs(upload_dir, exist_ok=True)
                with open(os.path.join(upload_dir, stored_name), 'wb') as out:
                    out.write(raw_bytes)
            except OSError:
                pass

            is_primary = not has_primary
            has_primary = True
            db.session.add(ProductImage(
                product_id=product.id,
                image_url=f'/api/products/images/{stored_name}',
                stored_name=stored_name,
                image_mime=mime,
                image_data=raw_bytes,
                is_primary=is_primary,
            ))

        db.session.commit()
        return jsonify(product.to_dict(include_variants=True, include_images=True)), 201

    data = request.get_json(silent=True) or {}
    url = (data.get('image_url') or data.get('url') or '').strip()
    if not url:
        return jsonify({'msg': 'Provide an image file or image_url'}), 400

    is_primary = bool(data.get('is_primary', not has_primary))
    if is_primary:
        for img in product.images:
            img.is_primary = False

    db.session.add(ProductImage(
        product_id=product.id,
        image_url=url,
        is_primary=is_primary,
    ))
    db.session.commit()
    return jsonify(product.to_dict(include_variants=True, include_images=True)), 201


@products_bp.route('/<int:product_id>/images/<int:image_id>/primary', methods=['PATCH'])
@jwt_required()
def set_primary_image(product_id, image_id):
    if not _require_admin():
        return jsonify({'msg': 'Admin privilege required'}), 403

    product = Product.query.get_or_404(product_id)
    target = ProductImage.query.filter_by(id=image_id, product_id=product.id).first_or_404()
    for img in product.images:
        img.is_primary = (img.id == target.id)
    db.session.commit()
    return jsonify(product.to_dict(include_variants=True, include_images=True)), 200


@products_bp.route('/<int:product_id>/images/<int:image_id>', methods=['DELETE'])
@jwt_required()
def delete_product_image(product_id, image_id):
    if not _require_admin():
        return jsonify({'msg': 'Admin privilege required'}), 403

    product = Product.query.get_or_404(product_id)
    image = ProductImage.query.filter_by(id=image_id, product_id=product.id).first_or_404()
    if image.stored_name:
        file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], 'products', image.stored_name)
        try:
            if os.path.exists(file_path):
                os.remove(file_path)
        except OSError:
            pass

    was_primary = image.is_primary
    db.session.delete(image)
    db.session.flush()
    if was_primary and product.images:
        product.images[0].is_primary = True
    db.session.commit()
    return jsonify(product.to_dict(include_variants=True, include_images=True)), 200


@products_bp.route('/<int:product_id>', methods=['DELETE'])
@jwt_required()
def delete_product(product_id):
    if not _require_admin():
        return jsonify({'msg': 'Admin privilege required'}), 403

    product = Product.query.get_or_404(product_id)

    # Preserve historical order line-item snapshots while allowing clean product deletion
    referencing_items = OrderItem.query.filter_by(product_id=product.id).all()
    for item in referencing_items:
        if not item.product_name_snapshot:
            item.product_name_snapshot = product.name
        if not item.fit_snapshot:
            item.fit_snapshot = product.fit
        if item.variant and not item.size_snapshot:
            item.size_snapshot = item.variant.size
        if item.variant and not item.colour_snapshot:
            item.colour_snapshot = item.variant.colour
        item.product_id = None
        item.variant_id = None

    for img in product.images:
        if img.stored_name:
            file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], 'products', img.stored_name)
            try:
                if os.path.exists(file_path):
                    os.remove(file_path)
            except OSError:
                pass

    db.session.delete(product)
    db.session.commit()
    return jsonify({'msg': 'Product deleted'}), 200
