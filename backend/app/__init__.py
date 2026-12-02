import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from .config import Config
from .models import db
from .routes import api_blueprint

jwt = JWTManager()
migrate = Migrate()


def create_app():
    instance_path = '/tmp/nantee_instance' if os.getenv('VERCEL') else None
    app = Flask(__name__, instance_path=instance_path) if instance_path else Flask(__name__)
    app.config.from_object(Config)

    for folder in (app.config['UPLOAD_FOLDER'], app.instance_path):
        try:
            os.makedirs(folder, exist_ok=True)
        except OSError:
            pass

    CORS(
        app,
        resources={r"/api/*": {"origins": "*"}},
        supports_credentials=False,
    )

    db.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)

    from .models import (  # noqa: F401
        user,
        category,
        product,
        product_image,
        product_variant,
        address,
        order,
        order_item,
        payment,
        custom_enquiry,
    )

    app.register_blueprint(api_blueprint, url_prefix='/api')

    @app.route('/api/health', methods=['GET'])
    def health():
        return jsonify({'status': 'ok'}), 200

    @app.route('/api/config/public', methods=['GET'])
    def public_config():
        rzp_enabled = bool(app.config.get('RAZORPAY_KEY_ID') and app.config.get('RAZORPAY_KEY_SECRET'))
        return jsonify({
            'upi_id': app.config.get('UPI_ID'),
            'upi_name': app.config.get('UPI_NAME'),
            'whatsapp_number': app.config.get('WHATSAPP_NUMBER'),
            'razorpay_enabled': rzp_enabled,
        }), 200

    with app.app_context():
        db.create_all()
        from .seed import seed_database
        seed_database()

    @app.cli.command('seed')
    def seed_command():
        from .seed import seed_database
        seed_database()
        print('Database seeded successfully.')

    return app
