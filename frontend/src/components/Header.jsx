import React, { useContext, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';

function Header() {
  const { cartCount, openCart } = useContext(CartContext);
  const { user } = useContext(AuthContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const toggleMenu = () => setMenuOpen((prev) => !prev);
  const closeMenu = () => setMenuOpen(false);

  const handleSectionLink = (e, hash) => {
    closeMenu();
    if (location.pathname === '/') {
      e.preventDefault();
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      e.preventDefault();
      navigate(`/#${hash}`);
      setTimeout(() => {
        const target = document.getElementById(hash);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  };

  return (
    <>
      <div className="announcement">PAN-INDIA SHIPPING · READY-MADE &amp; CUSTOM PRINTS</div>
      <header>
        <Link className="logo" to="/" onClick={closeMenu}>
          NanTee<span>.</span>
        </Link>
        <button
          className="menu-btn"
          id="menuBtn"
          onClick={toggleMenu}
          aria-expanded={menuOpen}
          aria-controls="mainNav"
        >
          Menu
        </button>
        <nav id="mainNav" className={menuOpen ? 'open' : ''} aria-label="Main">
          <NavLink to="/shop" onClick={closeMenu}>Shop tees</NavLink>
          <a href="/#custom" onClick={(e) => handleSectionLink(e, 'custom')}>Custom printing</a>
          <a href="/#how" onClick={(e) => handleSectionLink(e, 'how')}>How it works</a>
          {user ? (
            <>
              <NavLink to="/my-orders" onClick={closeMenu}>Orders</NavLink>
              <NavLink to="/account" onClick={closeMenu}>Account</NavLink>
              {user.is_admin && (
                <NavLink to="/admin" onClick={closeMenu}>Admin</NavLink>
              )}
            </>
          ) : (
            <NavLink to="/login" onClick={closeMenu}>Login</NavLink>
          )}
        </nav>
        <button className="bag" aria-label="Open shopping bag" onClick={openCart}>
          Bag (<span id="cartCount">{cartCount}</span>)
        </button>
      </header>
    </>
  );
}

export default Header;
