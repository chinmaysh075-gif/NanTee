import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { resolveBackendUrl } from '../services/api';
import { LIGHT_TEE_COLORS, TEE_COLORS } from '../utils/nantee';

function ProductCard({ product }) {
  const { addItem, openCart, showToast } = useContext(CartContext);
  const navigate = useNavigate();

  const variants = product.variants || [];
  const sizes = [...new Set(variants.map((v) => v.size))];
  const colors = [...new Set(variants.map((v) => v.colour))];

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState(colors[0] || 'Black');
  const [sizeInvalid, setSizeInvalid] = useState(false);
  const sizeRef = useRef(null);

  useEffect(() => {
    if (colors.length && !colors.includes(selectedColor)) {
      setSelectedColor(colors[0]);
    }
  }, [product.id]);

  const activeVariant = variants.find(
    (v) => v.size === selectedSize && v.colour === selectedColor
  );

  const displayPricePaise = activeVariant ? activeVariant.price_paise : product.price_paise;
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

  const handleAdd = () => {
    if (!selectedSize) {
      setSizeInvalid(true);
      showToast('Please choose a size first.');
      if (sizeRef.current) sizeRef.current.focus();
      return;
    }

    const colorToUse = selectedColor || colors[0] || '';
    const variant = variants.find(
      (v) => v.size === selectedSize && v.colour === colorToUse
    );
    if (!variant) {
      showToast('Selected size & colour combination is unavailable.');
      return;
    }
    if (variant.stock < 1) {
      showToast('Sorry, this variant is currently out of stock.');
      return;
    }

    addItem({
      id: product.id,
      name: product.name,
      price: variant.price_paise / 100,
      size: selectedSize,
      color: colorToUse,
      fit: product.fit,
      qty: 1,
      variant_id: variant.id,
    });
    openCart();
  };

  return (
    <article className="product" data-fit={(product.fit || '').toLowerCase()}>
      <div
        className="product-art"
        onClick={() => navigate(`/product/${product.id}`)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') navigate(`/product/${product.id}`);
        }}
        aria-label={`View ${product.name}`}
      >
        {product.tag && <span className="tag">{product.tag}</span>}
        {primaryImage?.image_url ? (
          <img
            src={resolveBackendUrl(primaryImage.image_url)}
            alt={product.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <>
            <div className="tee" style={{ background: teeBg }} />
            <div className={`print ${isLightTee ? 'dark' : ''}`}>{printText}</div>
          </>
        )}
      </div>

      <div className="meta">
        <div>
          <Link to={`/product/${product.id}`}>
            <b>{product.name}</b>
          </Link>
          <div className="muted">
            {product.fit}
            {product.fabric ? ` · ${product.fabric}` : ''}
          </div>
        </div>
        <b>₹{(displayPricePaise / 100).toLocaleString('en-IN')}</b>
      </div>

      <div className="variant-row">
        <select
          ref={sizeRef}
          className={sizeInvalid ? 'invalid' : ''}
          value={selectedSize}
          aria-label={`Size for ${product.name}`}
          onChange={(e) => {
            setSelectedSize(e.target.value);
            if (e.target.value) setSizeInvalid(false);
          }}
        >
          <option value="">Choose size</option>
          {sizes.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={selectedColor}
          aria-label={`Colour for ${product.name}`}
          onChange={(e) => setSelectedColor(e.target.value)}
        >
          {colors.length ? (
            colors.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))
          ) : (
            <option value="Black">Black</option>
          )}
        </select>
      </div>

      <button className="btn add" type="button" onClick={handleAdd}>
        Add to bag
      </button>
    </article>
  );
}

export default ProductCard;
