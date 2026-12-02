import React from 'react';
import { Link } from 'react-router-dom';

function PaymentFailurePage() {
  return (
    <section>
      <div className="auth-card" style={{ maxWidth: '520px' }}>
        <div className="eyebrow" style={{ color: 'var(--danger)' }}>
          Payment Incomplete
        </div>
        <h2>Payment Failed</h2>
        <p>
          Unfortunately, your payment could not be completed or verified. You can retry checkout
          with UPI, Cash on Delivery, or contact us on WhatsApp.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '18px' }}>
          <Link className="btn" to="/checkout">
            Retry Checkout
          </Link>
          <Link className="btn secondary" to="/">
            Return Home
          </Link>
        </div>
      </div>
    </section>
  );
}

export default PaymentFailurePage;
