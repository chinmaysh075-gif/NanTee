import React from 'react';
import { Link } from 'react-router-dom';

function AboutPage() {
  return (
    <section>
      <div className="eyebrow">About NanTee</div>
      <h2>Everyday essentials. Uncommon energy.</h2>
      <div className="two-col" style={{ marginTop: '24px' }}>
        <div className="card-box">
          <h3>Our Story</h3>
          <p>
            NanTee started with a simple idea: great T-shirts should feel substantial, fit right,
            and say something that actually reflects you. From bold NanTee originals to custom-printed
            runs for creators, teams, and events, we focus on heavyweight cotton, clean prints, and
            straightforward pan-India delivery.
          </p>
          <p>
            Whether you&apos;re ordering a single custom tee via DTF or a bulk screen-printed batch,
            every order goes through a human review before production.
          </p>
        </div>
        <div className="card-box">
          <h3>What We Make</h3>
          <p>
            <b>NanTee Originals:</b> 180 GSM regular-fit and 220 GSM oversized graphic tees crafted
            for everyday comfort.
          </p>
          <p>
            <b>Custom Printing:</b> Upload your PNG, JPG, or PDF artwork and tell us placement and
            quantity. We confirm the best print method, quote, and dispatch timeline.
          </p>
          <div style={{ display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap' }}>
            <Link className="btn" to="/shop">
              Shop Collection
            </Link>
            <Link className="btn secondary" to="/custom">
              Start Custom Order
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutPage;
