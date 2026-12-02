import React from 'react';
import { Link, useLocation } from 'react-router-dom';

function PoliciesPage() {
  const location = useLocation();
  const path = location.pathname;

  const active = path.includes('returns')
    ? 'returns'
    : path.includes('privacy')
    ? 'privacy'
    : 'shipping';

  return (
    <section>
      <div className="eyebrow">Store Policies</div>
      <h2>Shipping, Returns &amp; Privacy</h2>

      <div className="filters" style={{ marginTop: '18px' }}>
        <Link className={`filter ${active === 'shipping' ? 'active' : ''}`} to="/policies/shipping">
          Shipping Policy
        </Link>
        <Link className={`filter ${active === 'returns' ? 'active' : ''}`} to="/policies/returns">
          Returns &amp; Exchanges
        </Link>
        <Link className={`filter ${active === 'privacy' ? 'active' : ''}`} to="/policies/privacy">
          Privacy Policy
        </Link>
      </div>

      <div className="card-box" style={{ maxWidth: '820px' }}>
        {active === 'shipping' && (
          <>
            <h3>Pan-India Shipping</h3>
            <p>
              Ready-stock NanTee originals typically dispatch within 1–2 business days. Made-to-order
              and custom-printed T-shirts are produced after artwork and detail confirmation and
              generally dispatch within 3–6 business days depending on quantity.
            </p>
            <p>
              Tracking details are shared via WhatsApp and your order page once shipped. Any
              PIN-code specific shipping charges are confirmed clearly before dispatch.
            </p>
          </>
        )}

        {active === 'returns' && (
          <>
            <h3>Returns &amp; Exchanges</h3>
            <p>
              For ready-stock NanTee originals, unworn and unwashed items with original tags may be
              exchanged within 7 days of delivery if there is a sizing issue or manufacturing defect.
            </p>
            <p>
              Custom-printed T-shirts made with your uploaded artwork are non-returnable unless the
              garment arrives damaged or with a printing error on our part.
            </p>
          </>
        )}

        {active === 'privacy' && (
          <>
            <h3>Privacy Policy</h3>
            <p>
              We collect only the contact, delivery address, and custom artwork details needed to
              fulfil your T-shirt orders and communicate dispatch updates.
            </p>
            <p>
              No card details are stored on NanTee servers. Online payments are processed via
              secure payment gateways or verified directly via UPI.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

export default PoliciesPage;
