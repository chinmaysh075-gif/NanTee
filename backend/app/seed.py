from sqlalchemy.exc import IntegrityError
from .models import db
from .models.user import User
from .models.category import Category
from .models.product import Product
from .models.product_variant import ProductVariant


SAMPLE_PRODUCTS = [
    {
        'name': 'Make Some Noise',
        'description': 'Heavyweight 220 GSM combed cotton oversized drop-shoulder tee with crisp neon-lime puff screen print.',
        'price_paise': 69900,
        'fit': 'Oversized',
        'fabric': '220 GSM cotton',
        'tag': 'BESTSELLER',
        'print_text': 'MAKE\nSOME\nNOISE',
        'category': 'Oversized',
        'colours': ['Black', 'White', 'Olive'],
        'sizes': ['S', 'M', 'L', 'XL', 'XXL'],
    },
    {
        'name': 'Less Noise, More You',
        'description': 'Everyday breathable 180 GSM bio-washed cotton regular-fit tee with minimal typographic chest print.',
        'price_paise': 59900,
        'fit': 'Regular',
        'fabric': '180 GSM cotton',
        'tag': 'EVERYDAY',
        'print_text': 'LESS\nNOISE.\nMORE YOU.',
        'category': 'Regular Fit',
        'colours': ['White', 'Black', 'Sand'],
        'sizes': ['S', 'M', 'L', 'XL', 'XXL'],
    },
    {
        'name': 'Off Grid',
        'description': 'Relaxed 220 GSM oversized tee crafted for weekend escapes and bold graphic street styling.',
        'price_paise': 79900,
        'fit': 'Oversized',
        'fabric': '220 GSM cotton',
        'tag': 'NEW DROP',
        'print_text': 'OFF\nGRID',
        'category': 'Graphic Tees',
        'colours': ['Olive', 'Black', 'White'],
        'sizes': ['S', 'M', 'L', 'XL', 'XXL'],
    },
]


def seed_database():
    """Populate initial categories, sample NanTee products, and admin account if empty."""
    # Seed categories
    category_map = {}
    for cat_name in ['Oversized', 'Regular Fit', 'Graphic Tees']:
        cat = Category.query.filter_by(name=cat_name).first()
        if not cat:
            cat = Category(name=cat_name)
            db.session.add(cat)
            db.session.flush()
        category_map[cat_name] = cat

    # Seed sample products if none exist
    if Product.query.count() == 0:
        for item in SAMPLE_PRODUCTS:
            cat = category_map.get(item['category'])
            sizes = item['sizes']
            colours = item['colours']
            default_stock_per_variant = 25
            product = Product(
                name=item['name'],
                description=item['description'],
                price_paise=item['price_paise'],
                fit=item['fit'],
                fabric=item['fabric'],
                tag=item['tag'],
                print_text=item['print_text'],
                category_id=cat.id if cat else None,
                rating=4.8,
                stock=default_stock_per_variant * len(sizes) * len(colours),
            )
            db.session.add(product)
            db.session.flush()

            for colour in colours:
                for size in sizes:
                    variant = ProductVariant(
                        product_id=product.id,
                        size=size,
                        colour=colour,
                        stock=default_stock_per_variant,
                        price_paise=item['price_paise'],
                    )
                    db.session.add(variant)

    # Seed admin user if no admin exists
    if not User.query.filter_by(is_admin=True).first():
        admin = User(
            full_name='NanTee Admin',
            email='admin@nantee.in',
            mobile='9999999999',
            is_admin=True,
        )
        admin.set_password('admin123')
        db.session.add(admin)

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
