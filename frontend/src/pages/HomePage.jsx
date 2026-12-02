import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import CustomOrderSection from '../components/CustomOrderSection';

function HomePage() {
  const [products, setProducts] = useState([]);
  const [fitFilter, setFitFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get('/products')
      .then((res) => {
        if (Array.isArray(res.data)) {
          setProducts(res.data);
          setError('');
        } else {
          setProducts([]);
          setError('Unexpected API response from server.');
        }
      })
      .catch(() => {
        setError('Could not load products from server.');
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    fitFilter === 'all'
      ? products
      : products.filter((p) => (p.fit || '').toLowerCase() === fitFilter);

  return (
    <>
      <div className="hero">
        <div>
          <div className="eyebrow">Everyday essentials. Uncommon energy.</div>
          <h1>
            WEAR YOUR
            <br />
            <em>own</em> STORY.
          </h1>
          <p>
            Graphic tees for people who don&apos;t do ordinary. Shop NanTee originals or upload
            your artwork and make a T-shirt that&apos;s completely yours.
          </p>
          <div className="hero-actions">
            <a className="btn" href="#shop">
              Shop the collection ↗
            </a>
            <a className="btn secondary" href="#custom">
              Make your own
            </a>
          </div>
        </div>
        <div className="hero-art" role="img" aria-label="Black T-shirt with the print Make Some Noise">
          <div className="hero-shirt" />
          <strong>
            MAKE
            <br />
            SOME
            <br />
            NOISE
          </strong>
        </div>
      </div>

      <section id="shop">
        <div className="head">
          <div>
            <div className="eyebrow">NanTee originals</div>
            <h2>Find your fit.</h2>
          </div>
          <Link to="/shop" className="eyebrow" style={{ textDecoration: 'underline' }}>
            View full catalogue →
          </Link>
        </div>

        <div className="filters" role="group" aria-label="Filter by fit">
          <button
            type="button"
            className={`filter ${fitFilter === 'all' ? 'active' : ''}`}
            onClick={() => setFitFilter('all')}
          >
            All tees
          </button>
          <button
            type="button"
            className={`filter ${fitFilter === 'regular' ? 'active' : ''}`}
            onClick={() => setFitFilter('regular')}
          >
            Regular fit
          </button>
          <button
            type="button"
            className={`filter ${fitFilter === 'oversized' ? 'active' : ''}`}
            onClick={() => setFitFilter('oversized')}
          >
            Oversized
          </button>
        </div>

        {loading ? (
          <p className="muted">Loading tees…</p>
        ) : error ? (
          <div className="alert error">{error}</div>
        ) : (
          <div className="grid" id="productGrid">
            {filtered.length ? (
              filtered.map((p) => <ProductCard key={p.id} product={p} />)
            ) : (
              <p className="empty">No tees match this fit filter.</p>
            )}
          </div>
        )}
      </section>

      <CustomOrderSection />

      <section id="how">
        <div className="eyebrow">From first click to doorstep</div>
        <h2>How NanTee works.</h2>
        <div className="steps">
          <div className="step">
            <b>01 / DISCOVER</b>
            <h3>Choose a design</h3>
            <p>Pick a NanTee original or upload your own artwork for a custom print.</p>
          </div>
          <div className="step">
            <b>02 / CONFIRM</b>
            <h3>Approve the details</h3>
            <p>We confirm size, colour, print method, final price, shipping and production time.</p>
          </div>
          <div className="step">
            <b>03 / CREATE</b>
            <h3>Print &amp; dispatch</h3>
            <p>Choose ready stock or made-to-order. We prepare your order and share dispatch details.</p>
          </div>
        </div>
      </section>
    </>
  );
}

export default HomePage;
