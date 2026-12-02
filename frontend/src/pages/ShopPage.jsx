import React, { useEffect, useState } from 'react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';

function ShopPage() {
  const [products, setProducts] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [fitFilter, setFitFilter] = useState('all');
  const [sizeFilter, setSizeFilter] = useState('');
  const [colorFilter, setColorFilter] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/products')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setProducts(list);
        setFiltered(list);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let temp = [...products];
    if (fitFilter !== 'all') {
      temp = temp.filter((p) => (p.fit || '').toLowerCase() === fitFilter);
    }
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      temp = temp.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          (p.description && p.description.toLowerCase().includes(term))
      );
    }
    if (sizeFilter) {
      temp = temp.filter((p) => p.variants?.some((v) => v.size === sizeFilter && v.stock > 0));
    }
    if (colorFilter) {
      temp = temp.filter((p) =>
        p.variants?.some((v) => v.colour.toLowerCase() === colorFilter.toLowerCase())
      );
    }
    if (sortBy === 'price_asc') {
      temp.sort((a, b) => a.price_paise - b.price_paise);
    } else if (sortBy === 'price_desc') {
      temp.sort((a, b) => b.price_paise - a.price_paise);
    } else if (sortBy === 'new') {
      temp.sort((a, b) => b.id - a.id);
    }
    setFiltered(temp);
  }, [fitFilter, sizeFilter, colorFilter, sortBy, search, products]);

  const allSizes = Array.from(
    new Set(products.flatMap((p) => (p.variants || []).map((v) => v.size)))
  );
  const allColors = Array.from(
    new Set(products.flatMap((p) => (p.variants || []).map((v) => v.colour)))
  ).sort();

  return (
    <section id="shop">
      <div className="head">
        <div>
          <div className="eyebrow">NanTee originals</div>
          <h2>Find your fit.</h2>
        </div>
        <div className="eyebrow">{filtered.length} designs</div>
      </div>

      <div className="filters" role="group" aria-label="Filters">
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
        <select
          className="filter-select"
          value={sizeFilter}
          onChange={(e) => setSizeFilter(e.target.value)}
          aria-label="Filter by size"
        >
          <option value="">All sizes</option>
          {allSizes.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={colorFilter}
          onChange={(e) => setColorFilter(e.target.value)}
          aria-label="Filter by colour"
        >
          <option value="">All colours</option>
          {allColors.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort products"
        >
          <option value="">Sort: Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="new">Newest</option>
        </select>
        <input
          className="filter-input"
          type="text"
          placeholder="Search tees…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="muted">Loading products…</p>
      ) : (
        <div className="grid" id="productGrid">
          {filtered.length ? (
            filtered.map((p) => <ProductCard key={p.id} product={p} />)
          ) : (
            <p className="empty">No products match the selected filters.</p>
          )}
        </div>
      )}
    </section>
  );
}

export default ShopPage;
