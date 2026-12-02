import os
import ssl
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
IS_VERCEL = bool(os.getenv('VERCEL'))


def _clean_raw_db_url(raw_uri):
    uri = (raw_uri or '').strip()
    if uri.startswith('psql '):
        uri = uri[5:].strip()
    if (uri.startswith("'") and uri.endswith("'")) or (uri.startswith('"') and uri.endswith('"')):
        uri = uri[1:-1].strip()
    return uri


def _build_db_config():
    default_db = 'sqlite:////tmp/nantee.db' if IS_VERCEL else 'sqlite:///nantee.db'
    raw_uri = _clean_raw_db_url(os.getenv('DATABASE_URL', default_db)) or default_db
    engine_options = {'pool_pre_ping': True}

    if raw_uri.startswith('postgres://') or raw_uri.startswith('postgresql://'):
        parsed = urlparse(raw_uri)
        qs = parse_qs(parsed.query, keep_blank_values=True)
        sslmode = (qs.pop('sslmode', [''])[0] or '').lower()
        qs.pop('channel_binding', None)

        use_ssl = sslmode in ('require', 'verify-ca', 'verify-full') or 'neon.tech' in (parsed.hostname or '')
        if use_ssl:
            engine_options['connect_args'] = {'ssl_context': ssl.create_default_context()}

        clean_query = urlencode(qs, doseq=True)
        uri = urlunparse(parsed._replace(scheme='postgresql+pg8000', query=clean_query))
        return uri, engine_options

    return raw_uri, engine_options


_DB_URI, _DB_ENGINE_OPTIONS = _build_db_config()


class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'nantee-dev-secret-key-at-least-32-chars')
    SQLALCHEMY_DATABASE_URI = _DB_URI
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = _DB_ENGINE_OPTIONS
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'nantee-jwt-secret-key-at-least-32-chars')
    RAZORPAY_KEY_ID = os.getenv('RAZORPAY_KEY_ID', '')
    RAZORPAY_KEY_SECRET = os.getenv('RAZORPAY_KEY_SECRET', '')
    UPI_ID = os.getenv('UPI_ID', '8095124534@upi')
    UPI_NAME = os.getenv('UPI_NAME', 'NanTee')
    WHATSAPP_NUMBER = os.getenv('WHATSAPP_NUMBER', '918095124534')
    UPLOAD_FOLDER = os.getenv(
        'UPLOAD_FOLDER',
        '/tmp/nantee_uploads' if IS_VERCEL else os.path.join(BASE_DIR, 'uploads'),
    )
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10 MB
