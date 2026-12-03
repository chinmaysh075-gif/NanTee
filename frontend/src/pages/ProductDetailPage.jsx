import React, { useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { resolveBackendUrl } from '../services/api';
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
  const [activeImageUrl, setActiveImageUrl] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((res) => {
        setProduct(res.data);
        const firstColor = res.data.variants?.[0]?.colour || 'Black';
        setSelectedColor(firstColor);
        const imgs = res.data.images || [];
        const primary = imgs.find((i) => i.is_primary) || imgs[0];
        setActiveImageUrl(primary?.image_url || '');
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

  const images = product.images || [];
  const primaryImage = images.find((img) => img.is_primary) || images[0];
  const shownImageUrl = activeImageUrl || primaryImage?.image_url || '';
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
        <div>
          <div className="product-art detail-art">
            {product.tag && <span className="tag">{product.tag}</span>}
            {shownImageUrl ? (
              <img
                src={resolveBackendUrl(shownImageUrl)}
                alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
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
          {images.length > 1 && (
            <div className="thumb-strip">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  className={`thumb-btn ${shownImageUrl === img.image_url ? 'active' : ''}`}
                  onClick={() => setActiveImageUrl(img.image_url)}
                >
                  <img src={resolveBackendUrl(img.image_url)} alt={product.name} />
                </button>
              ))}
            </div>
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
