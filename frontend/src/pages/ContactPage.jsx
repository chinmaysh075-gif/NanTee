import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';

function ContactPage() {
  const { publicConfig } = useContext(CartContext);
  const waNumber = publicConfig?.whatsapp_number || '918095124534';

  return (
    <section>
      <div className="eyebrow">Get in touch</div>
      <h2>Contact NanTee</h2>
      <div className="two-col" style={{ marginTop: '24px' }}>
        <div className="card-box">
          <h3>WhatsApp &amp; Order Support</h3>
          <p>
            Need help choosing a size, confirming custom artwork placement, or checking dispatch
            status? Message us directly on WhatsApp.
          </p>
          <p>
            <b>WhatsApp:</b> +91 {waNumber.replace(/^91/, '')}
            <br />
            <b>Hours:</b> Mon–Sat, 10:00 AM – 7:00 PM IST
          </p>
          <a
            href={`https://wa.me/${waNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn"
          >
            Chat on WhatsApp ↗
          </a>
        </div>
        <div className="card-box">
          <h3>Custom &amp; Bulk Enquiries</h3>
          <p>
            Have artwork ready for DTF or screen printing? Use our custom enquiry uploader so we
            receive your specs and file right away.
          </p>
          <Link className="btn secondary" to="/custom">
            Upload Custom Artwork ↗
          </Link>
        </div>
      </div>
    </section>
  );
}

export default ContactPage;
