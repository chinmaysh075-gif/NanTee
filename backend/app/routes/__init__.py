from flask import Blueprint

api_blueprint = Blueprint('api', __name__)

from .auth import auth_bp
from .products import products_bp
from .orders import orders_bp
from .payments import payments_bp
from .custom import custom_bp
from .admin import admin_bp

api_blueprint.register_blueprint(auth_bp, url_prefix='/auth')
api_blueprint.register_blueprint(products_bp, url_prefix='/products')
api_blueprint.register_blueprint(orders_bp, url_prefix='/orders')
api_blueprint.register_blueprint(payments_bp, url_prefix='/payments')
api_blueprint.register_blueprint(custom_bp, url_prefix='/custom-enquiries')
api_blueprint.register_blueprint(admin_bp, url_prefix='/admin')
