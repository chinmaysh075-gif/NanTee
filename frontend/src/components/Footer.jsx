import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';

function Footer() {
  const { publicConfig } = useContext(CartContext);
  const waNumber = publicConfig?.whatsapp_number || '918095124534';

  return (
    <footer>
      <div>
        <b style={{ fontSize: '23px' }}>NanTee.</b>
        <p>
          Wear your own story.<br />
          Pan-India custom and graphic T-shirts.
        </p>
      </div>
      <div>
        <div className="footer-links">
          <Link to="/shop">Shop</Link>
          <Link to="/custom">Custom Printing</Link>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/policies/shipping">Shipping</Link>
          <Link to="/policies/returns">Returns</Link>
          <Link to="/policies/privacy">Privacy</Link>
          <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer">
            WhatsApp us
          </a>
        </div>
        <p>© 2026 NanTee. Pan-India ready-made &amp; custom printed tees.</p>
      </div>
    </footer>
  );
}

export default Footer;
