import React from 'react';
import { useLocation, Link } from 'react-router-dom';

function PaymentSuccessPage() {
  const location = useLocation();
  const orderId = location.state?.orderId || 'Confirmed';
  const waUrl = location.state?.waUrl;

  return (
    <section>
      <div className="auth-card" style={{ maxWidth: '540px' }}>
        <div className="eyebrow">Order Confirmed</div>
        <h2>Thank you for your order.</h2>
        <p>
          Your order reference is <b>{orderId}</b>. We will share confirmation and dispatch
          updates on WhatsApp.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '18px' }}>
          <Link className="btn" to="/shop">
            Continue Shopping
          </Link>
          <Link className="btn secondary" to="/my-orders">
            My Orders
          </Link>
          {waUrl && (
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn secondary">
              Send on WhatsApp ↗
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

export default PaymentSuccessPage;
