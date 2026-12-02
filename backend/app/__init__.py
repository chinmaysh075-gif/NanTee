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


def _init_db(app):
    try:
        with app.app_context():
            db.create_all()
            from .seed import seed_database
            seed_database()
        app.config['DB_INITIALIZED'] = True
        app.config['DB_INIT_ERROR'] = None
        return True
    except Exception as exc:
        app.config['DB_INITIALIZED'] = False
        app.config['DB_INIT_ERROR'] = str(exc)
        return False


def create_app():
    instance_path = '/tmp/nantee_instance' if os.getenv('VERCEL') else None
    app = Flask(__name__, instance_path=instance_path) if instance_path else Flask(__name__)
    app.config.from_object(Config)
    app.url_map.strict_slashes = False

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

    _init_db(app)

    @app.before_request
    def ensure_db_ready():
        if not app.config.get('DB_INITIALIZED'):
            _init_db(app)

    @app.route('/api/health', methods=['GET'])
    def health():
        ready = app.config.get('DB_INITIALIZED') or _init_db(app)
        db_uri = app.config.get('SQLALCHEMY_DATABASE_URI', '')
        db_kind = 'postgres' if 'postgres' in db_uri else 'sqlite'
        payload = {
            'status': 'ok' if ready else 'degraded',
            'db_backend': db_kind,
            'db_initialized': bool(ready),
        }
        if not ready:
            payload['error'] = app.config.get('DB_INIT_ERROR')
            return jsonify(payload), 500
        return jsonify(payload), 200

    @app.route('/api/config/public', methods=['GET'])
    def public_config():
        rzp_enabled = bool(app.config.get('RAZORPAY_KEY_ID') and app.config.get('RAZORPAY_KEY_SECRET'))
        return jsonify({
            'upi_id': app.config.get('UPI_ID'),
            'upi_name': app.config.get('UPI_NAME'),
            'whatsapp_number': app.config.get('WHATSAPP_NUMBER'),
            'razorpay_enabled': rzp_enabled,
        }), 200

    @app.cli.command('seed')
    def seed_command():
        from .seed import seed_database
        seed_database()
        print('Database seeded successfully.')

    return app
