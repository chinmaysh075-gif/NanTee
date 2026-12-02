import os
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))


def _database_uri():
    uri = os.getenv('DATABASE_URL', 'sqlite:///nantee.db')
    if uri.startswith('postgres://'):
        uri = uri.replace('postgres://', 'postgresql://', 1)
    return uri


class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'nantee-dev-secret-key-at-least-32-chars')
    SQLALCHEMY_DATABASE_URI = _database_uri()
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'nantee-jwt-secret-key-at-least-32-chars')
    RAZORPAY_KEY_ID = os.getenv('RAZORPAY_KEY_ID', '')
    RAZORPAY_KEY_SECRET = os.getenv('RAZORPAY_KEY_SECRET', '')
    UPI_ID = os.getenv('UPI_ID', '8095124534@upi')
    UPI_NAME = os.getenv('UPI_NAME', 'NanTee')
    WHATSAPP_NUMBER = os.getenv('WHATSAPP_NUMBER', '918095124534')
    UPLOAD_FOLDER = os.getenv('UPLOAD_FOLDER', os.path.join(BASE_DIR, 'uploads'))
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10 MB
