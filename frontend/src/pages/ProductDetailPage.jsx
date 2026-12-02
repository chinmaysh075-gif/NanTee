import React, { useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';
import { CartContext } from '../context/CartContext';
import { LIGHT_TEE_COLORS, TEE_COLORS } from '../utils/nantee';

function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addItem, openCart, showToast } = useContext(CartContext);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((res) => {
        setProduct(res.data);
        const firstColor = res.data.variants?.[0]?.colour || 'Black';
        setSelectedColor(firstColor);
        setError('');
      })
      .catch(() => setError('Product not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <section>
        <p className="muted">Loading product…</p>
      </section>
    );
  }

  if (error || !product) {
    return (
      <section>
        <div className="alert error">{error || 'Product not found.'}</div>
        <Link className="btn" to="/shop">
          Back to shop
        </Link>
      </section>
    );
  }

  const variants = product.variants || [];
  const sizes = [...new Set(variants.map((v) => v.size))];
  const colors = [...new Set(variants.map((v) => v.colour))];
  const selectedVariant = variants.find(
    (v) => v.size === selectedSize && v.colour === selectedColor
  );

  const primaryImage = product.images?.find((img) => img.is_primary) || product.images?.[0];
  const teeBg = TEE_COLORS[selectedColor] || '#252525';
  const isLightTee = LIGHT_TEE_COLORS.includes(selectedColor);
  const printText =
    product.print_text ||
    product.name
      .toUpperCase()
      .split(' ')
      .slice(0, 3)
      .join('\n');

  const displayPrice = selectedVariant ? selectedVariant.price_paise : product.price_paise;

  const handleAdd = () => {
    if (!selectedSize) {
      showToast('Please choose a size first.');
      return;
    }
    if (!selectedVariant) {
      showToast('Selected variant is unavailable.');
      return;
    }
    if (selectedVariant.stock < qty) {
      showToast(`Only ${selectedVariant.stock} left in stock.`);
      return;
    }

    addItem({
      id: product.id,
      name: product.name,
      price: selectedVariant.price_paise / 100,
      size: selectedSize,
      color: selectedColor,
      fit: product.fit,
      qty,
      variant_id: selectedVariant.id,
    });
    openCart();
  };

  return (
    <section>
      <div style={{ marginBottom: '18px' }}>
        <Link to="/shop" className="link-btn">
          ← Back to all tees
        </Link>
      </div>

      <div className="two-col">
        <div className="product-art detail-art">
          {product.tag && <span className="tag">{product.tag}</span>}
          {primaryImage?.image_url ? (
            <img
              src={primaryImage.image_url}
              alt={product.name}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'cover' }}
            />
          ) : (
            <>
              <div className="tee" style={{ background: teeBg }} />
              <div className={`print ${isLightTee ? 'dark' : ''}`} style={{ fontSize: '24px' }}>
                {printText}
              </div>
            </>
          )}
        </div>

        <div className="card-box">
          <div className="eyebrow">
            {product.fit}
            {product.fabric ? ` · ${product.fabric}` : ''}
          </div>
          <h2 style={{ marginTop: '8px' }}>{product.name}</h2>
          <p style={{ fontSize: '20px', fontWeight: 900, color: 'var(--ink)' }}>
            ₹{(displayPrice / 100).toLocaleString('en-IN')}
          </p>
          <p>{product.description}</p>

          <div className="variant-row">
            <select value={selectedSize} onChange={(e) => setSelectedSize(e.target.value)}>
              <option value="">Choose size</option>
              {sizes.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select value={selectedColor} onChange={(e) => setSelectedColor(e.target.value)}>
              {colors.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <label className="field">
            Quantity
            <input
              type="number"
              min="1"
              max={selectedVariant ? Math.max(1, selectedVariant.stock) : 20}
              value={qty}
              onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
            />
          </label>

          {selectedVariant && (
            <p className="hint">
              {selectedVariant.stock > 0
                ? `${selectedVariant.stock} units available in ${selectedSize} / ${selectedColor}`
                : 'Out of stock for this combination'}
            </p>
          )}

          <button type="button" className="btn" style={{ width: '100%', marginTop: '12px' }} onClick={handleAdd}>
            Add to bag
          </button>
        </div>
      </div>
    </section>
  );
}

export default ProductDetailPage;
