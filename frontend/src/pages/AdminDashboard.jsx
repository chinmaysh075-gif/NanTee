import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { resolveBackendUrl } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import { buildWhatsAppUrl } from '../utils/nantee';

const DEFAULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

const EMPTY_PRODUCT_FORM = {
  name: '',
  fit: 'Oversized',
  fabric: '220 GSM cotton',
  price_rupees: '699',
  tag: 'NEW DROP',
  print_text: '',
  description: '',
  colours: 'Black, White, Olive',
  stock_per_variant: '20',
  image_url: '',
};

function AdminDashboard() {
  const { user, loading: authLoading } = useContext(AuthContext);
  const { showToast, publicConfig } = useContext(CartContext);

  const [tab, setTab] = useState('products');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  // Create product + photo upload state
  const [newProduct, setNewProduct] = useState(EMPTY_PRODUCT_FORM);
  const [newPhotoFiles, setNewPhotoFiles] = useState([]);
  const [creating, setCreating] = useState(false);

  // Edit product + photo manager modal state
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editPhotoUrl, setEditPhotoUrl] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // Order details modal state
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  const loadAll = async () => {
    setLoadingData(true);
    try {
      const [dashRes, ordersRes, prodRes, enqRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/orders'),
        api.get('/admin/products'),
        api.get('/admin/custom-enquiries'),
      ]);
      setStats(dashRes.data);
      setOrders(ordersRes.data);
      setProducts(prodRes.data);
      setEnquiries(enqRes.data);
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Failed to load admin data.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (user?.is_admin) {
      loadAll();
    }
  }, [user]);

  if (authLoading) {
    return (
      <section>
        <p className="muted">Checking permissions…</p>
      </section>
    );
  }

  if (!user || !user.is_admin) {
    return (
      <section>
        <div className="auth-card">
          <div className="eyebrow">Restricted</div>
          <h2>Admin Access Required</h2>
          <p>Please sign in with an administrator account to access the NanTee dashboard.</p>
          <Link className="btn" to="/login">
            Sign In
          </Link>
        </div>
      </section>
    );
  }

  const handlePhotoFilesPick = (e) => {
    const files = Array.from(e.target.files || []);
    const valid = [];
    for (const file of files) {
      if (file.size > 4 * 1024 * 1024) {
        showToast(`${file.name} is larger than 4 MB and was skipped.`);
        continue;
      }
      valid.push({ file, preview: URL.createObjectURL(file) });
    }
    setNewPhotoFiles((prev) => [...prev, ...valid]);
    e.target.value = '';
  };

  const removeNewPhotoFile = (index) => {
    setNewPhotoFiles((prev) => {
      const target = prev[index];
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    const pricePaise = Math.round(parseFloat(newProduct.price_rupees) * 100);
    if (!newProduct.name.trim() || !(pricePaise > 0)) {
      showToast('Please provide valid product name and price.');
      return;
    }

    const colours = newProduct.colours
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const stockEach = Math.max(0, parseInt(newProduct.stock_per_variant, 10) || 10);
    const variants = [];
    for (const colour of colours.length ? colours : ['Black']) {
      for (const size of DEFAULT_SIZES) {
        variants.push({ size, colour, stock: stockEach, price_paise: pricePaise });
      }
    }

    const initialImages = newProduct.image_url.trim()
      ? [{ url: newProduct.image_url.trim(), is_primary: true }]
      : [];

    setCreating(true);
    try {
      const res = await api.post('/products/', {
        name: newProduct.name.trim(),
        fit: newProduct.fit,
        fabric: newProduct.fabric.trim() || null,
        price_paise: pricePaise,
        tag: newProduct.tag.trim() || null,
        print_text: newProduct.print_text.trim() || null,
        description: newProduct.description.trim() || null,
        variants,
        images: initialImages,
      });

      let createdProduct = res.data;

      if (newPhotoFiles.length > 0) {
        const formData = new FormData();
        newPhotoFiles.forEach((item) => formData.append('photos', item.file));
        const imgRes = await api.post(`/products/${createdProduct.id}/images`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        createdProduct = imgRes.data;
      }

      newPhotoFiles.forEach((item) => item.preview && URL.revokeObjectURL(item.preview));
      setNewPhotoFiles([]);
      setNewProduct(EMPTY_PRODUCT_FORM);
      setProducts((prev) => [...prev, createdProduct]);
      showToast('Product and photos uploaded!');
      loadAll();
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Failed to create product.');
    } finally {
      setCreating(false);
    }
  };

  const openEditProduct = (product) => {
    const colours = [...new Set((product.variants || []).map((v) => v.colour))];
    const avgStock = product.variants?.length
      ? Math.round(product.variants.reduce((sum, v) => sum + v.stock, 0) / product.variants.length)
      : product.stock || 0;

    setEditingProduct(product);
    setEditForm({
      name: product.name || '',
      fit: product.fit || 'Oversized',
      fabric: product.fabric || '',
      price_rupees: String((product.price_paise || 0) / 100),
      tag: product.tag || '',
      print_text: product.print_text || '',
      description: product.description || '',
      colours: colours.join(', ') || 'Black',
      stock_per_variant: String(avgStock),
    });
    setEditPhotoUrl('');
  };

  const handleSaveEditProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct || !editForm) return;

    const pricePaise = Math.round(parseFloat(editForm.price_rupees) * 100);
    if (!editForm.name.trim() || !(pricePaise > 0)) {
      showToast('Valid product name and price are required.');
      return;
    }

    const colours = editForm.colours
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const stockEach = Math.max(0, parseInt(editForm.stock_per_variant, 10) || 0);
    const variants = [];
    for (const colour of colours.length ? colours : ['Black']) {
      for (const size of DEFAULT_SIZES) {
        variants.push({ size, colour, stock: stockEach, price_paise: pricePaise });
      }
    }

    setSavingEdit(true);
    try {
      const res = await api.put(`/products/${editingProduct.id}`, {
        name: editForm.name.trim(),
        fit: editForm.fit,
        fabric: editForm.fabric.trim() || null,
        price_paise: pricePaise,
        tag: editForm.tag.trim() || null,
        print_text: editForm.print_text.trim() || null,
        description: editForm.description.trim() || null,
        variants,
      });
      setEditingProduct(res.data);
      setProducts((prev) => prev.map((p) => (p.id === res.data.id ? res.data : p)));
      showToast('Product details updated.');
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Failed to update product.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleUploadMorePhotos = async (e) => {
    if (!editingProduct) return;
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const formData = new FormData();
    let count = 0;
    for (const file of files) {
      if (file.size > 4 * 1024 * 1024) {
        showToast(`${file.name} exceeds 4 MB and was skipped.`);
        continue;
      }
      formData.append('photos', file);
      count += 1;
    }
    e.target.value = '';
    if (!count) return;

    setUploadingPhotos(true);
    try {
      const res = await api.post(`/products/${editingProduct.id}/images`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setEditingProduct(res.data);
      setProducts((prev) => prev.map((p) => (p.id === res.data.id ? res.data : p)));
      showToast('Product photos uploaded.');
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Failed to upload photos.');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleAddPhotoByUrl = async () => {
    if (!editingProduct || !editPhotoUrl.trim()) return;
    setUploadingPhotos(true);
    try {
      const res = await api.post(`/products/${editingProduct.id}/images`, {
        image_url: editPhotoUrl.trim(),
      });
      setEditingProduct(res.data);
      setProducts((prev) => prev.map((p) => (p.id === res.data.id ? res.data : p)));
      setEditPhotoUrl('');
      showToast('Photo URL added.');
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Failed to add photo URL.');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleSetPrimaryImage = async (productId, imageId) => {
    try {
      const res = await api.patch(`/products/${productId}/images/${imageId}/primary`);
      setEditingProduct(res.data);
      setProducts((prev) => prev.map((p) => (p.id === res.data.id ? res.data : p)));
      showToast('Primary photo updated.');
    } catch {
      showToast('Could not update primary photo.');
    }
  };

  const handleDeleteProductImage = async (productId, imageId) => {
    try {
      const res = await api.delete(`/products/${productId}/images/${imageId}`);
      setEditingProduct(res.data);
      setProducts((prev) => prev.map((p) => (p.id === res.data.id ? res.data : p)));
      showToast('Product photo deleted.');
    } catch {
      showToast('Could not delete product photo.');
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}" and all its photos/variants?`)) return;
    try {
      await api.delete(`/products/${product.id}`);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      if (editingProduct?.id === product.id) setEditingProduct(null);
      showToast('Product deleted.');
      loadAll();
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Could not delete product.');
    }
  };

  const openOrderDetails = async (order) => {
    setSelectedOrder(order);
    try {
      const res = await api.get(`/admin/orders/${order.id}`);
      setSelectedOrder(res.data);
    } catch {
      // keep existing order summary if detail refresh fails
    }
  };

  const handleOrderUpdate = async (orderId, field, value) => {
    try {
      const res = await api.patch(`/admin/orders/${orderId}`, { [field]: value });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data : o)));
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => ({ ...prev, ...res.data }));
      }
      showToast('Order updated.');
    } catch {
      showToast('Failed to update order.');
    }
  };

  const handleEnquiryUpdate = async (enquiryId, updates) => {
    try {
      const res = await api.patch(`/admin/custom-enquiries/${enquiryId}`, updates);
      setEnquiries((prev) => prev.map((e) => (e.id === enquiryId ? res.data : e)));
      showToast('Enquiry updated.');
    } catch {
      showToast('Failed to update enquiry.');
    }
  };

  const filteredOrders =
    orderStatusFilter === 'all'
      ? orders
      : orders.filter((o) => o.order_status === orderStatusFilter);

  return (
    <section>
      <div className="head">
        <div>
          <div className="eyebrow">Operations</div>
          <h2>Admin Dashboard</h2>
        </div>
        <button type="button" className="btn secondary sm" onClick={loadAll} disabled={loadingData}>
          {loadingData ? 'Refreshing…' : 'Refresh Data'}
        </button>
      </div>

      <div className="filters">
        <button
          type="button"
          className={`filter ${tab === 'products' ? 'active' : ''}`}
          onClick={() => setTab('products')}
        >
          Products &amp; Photos ({products.length})
        </button>
        <button
          type="button"
          className={`filter ${tab === 'orders' ? 'active' : ''}`}
          onClick={() => setTab('orders')}
        >
          Orders ({orders.length})
        </button>
        <button
          type="button"
          className={`filter ${tab === 'enquiries' ? 'active' : ''}`}
          onClick={() => setTab('enquiries')}
        >
          Custom Enquiries ({enquiries.length})
        </button>
        <button
          type="button"
          className={`filter ${tab === 'overview' ? 'active' : ''}`}
          onClick={() => setTab('overview')}
        >
          Overview
        </button>
      </div>

      {tab === 'overview' && stats && (
        <div className="stat-grid">
          <div className="stat-card">
            <div className="eyebrow">Total Revenue</div>
            <div className="stat-value">
              ₹{(stats.total_revenue_paise / 100).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="stat-card">
            <div className="eyebrow">Total Orders</div>
            <div className="stat-value">{stats.total_orders}</div>
          </div>
          <div className="stat-card">
            <div className="eyebrow">Pending Orders</div>
            <div className="stat-value">{stats.pending_orders}</div>
          </div>
          <div className="stat-card">
            <div className="eyebrow">Custom Enquiries</div>
            <div className="stat-value">
              {stats.total_enquiries} ({stats.new_enquiries} new)
            </div>
          </div>
          <div className="stat-card">
            <div className="eyebrow">Products</div>
            <div className="stat-value">{stats.total_products}</div>
          </div>
          <div className="stat-card">
            <div className="eyebrow">Customers</div>
            <div className="stat-value">{stats.total_customers}</div>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="two-col">
          <form className="card-box" onSubmit={handleCreateProduct}>
            <b>UPLOAD NEW PRODUCT &amp; PHOTOS</b>
            <label className="field">
              Product Name
              <input
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                placeholder="e.g. Night Owl"
                required
              />
            </label>
            <div className="variant-row">
              <label className="field">
                Fit
                <select
                  value={newProduct.fit}
                  onChange={(e) => setNewProduct({ ...newProduct, fit: e.target.value })}
                >
                  <option value="Oversized">Oversized</option>
                  <option value="Regular">Regular</option>
                </select>
              </label>
              <label className="field">
                Price (₹)
                <input
                  type="number"
                  min="99"
                  value={newProduct.price_rupees}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, price_rupees: e.target.value })
                  }
                  required
                />
              </label>
            </div>
            <div className="variant-row">
              <label className="field">
                Fabric / GSM
                <input
                  value={newProduct.fabric}
                  onChange={(e) => setNewProduct({ ...newProduct, fabric: e.target.value })}
                />
              </label>
              <label className="field">
                Badge Tag
                <input
                  value={newProduct.tag}
                  onChange={(e) => setNewProduct({ ...newProduct, tag: e.target.value })}
                />
              </label>
            </div>
            <label className="field">
              Upload Product Photos (PNG / JPG / WEBP, max 4 MB each)
              <input
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp,.gif"
                onChange={handlePhotoFilesPick}
              />
            </label>
            {newPhotoFiles.length > 0 && (
              <div className="photo-grid">
                {newPhotoFiles.map((item, idx) => (
                  <div className="photo-card" key={`${item.file.name}-${idx}`}>
                    <img src={item.preview} alt={item.file.name} />
                    <button
                      type="button"
                      className="btn danger sm"
                      onClick={() => removeNewPhotoFile(idx)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
            <label className="field">
              Or Primary Image URL (optional)
              <input
                type="url"
                value={newProduct.image_url}
                onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
                placeholder="https://..."
              />
            </label>
            <label className="field">
              Tee Graphic Print Text (used if no photo uploaded)
              <textarea
                rows={2}
                value={newProduct.print_text}
                onChange={(e) => setNewProduct({ ...newProduct, print_text: e.target.value })}
                placeholder={'NIGHT\nOWL'}
              />
            </label>
            <label className="field">
              Colours (comma separated)
              <input
                value={newProduct.colours}
                onChange={(e) => setNewProduct({ ...newProduct, colours: e.target.value })}
              />
            </label>
            <label className="field">
              Stock per Size/Colour Variant
              <input
                type="number"
                min="0"
                value={newProduct.stock_per_variant}
                onChange={(e) =>
                  setNewProduct({ ...newProduct, stock_per_variant: e.target.value })
                }
              />
            </label>
            <label className="field">
              Description
              <textarea
                rows={2}
                value={newProduct.description}
                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
              />
            </label>
            <button type="submit" className="btn" style={{ width: '100%' }} disabled={creating}>
              {creating ? 'Uploading…' : 'Upload Product'}
            </button>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Product Details</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty">
                      No products found. Upload your first product on the left.
                    </td>
                  </tr>
                ) : (
                  products.map((p) => {
                    const primary =
                      p.images?.find((img) => img.is_primary) || p.images?.[0];
                    return (
                      <tr key={p.id}>
                        <td>
                          {primary?.image_url ? (
                            <img
                              src={resolveBackendUrl(primary.image_url)}
                              alt={p.name}
                              className="admin-thumb"
                            />
                          ) : (
                            <div
                              className="admin-thumb"
                              style={{
                                display: 'grid',
                                placeItems: 'center',
                                fontSize: '10px',
                                color: 'var(--muted)',
                              }}
                            >
                              TEE
                            </div>
                          )}
                          <div className="muted">{p.images?.length || 0} photos</div>
                        </td>
                        <td>
                          <b>{p.name}</b>
                          <div className="muted">
                            {p.fit}
                            {p.fabric ? ` · ${p.fabric}` : ''}
                            {p.tag ? ` · ${p.tag}` : ''}
                          </div>
                          {p.description && (
                            <div className="muted" style={{ maxWidth: '220px' }}>
                              {p.description.slice(0, 70)}
                              {p.description.length > 70 ? '…' : ''}
                            </div>
                          )}
                        </td>
                        <td>₹{(p.price_paise / 100).toLocaleString('en-IN')}</td>
                        <td>{p.stock}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn secondary sm"
                              onClick={() => openEditProduct(p)}
                            >
                              Edit / Photos
                            </button>
                            <button
                              type="button"
                              className="btn danger sm"
                              onClick={() => handleDeleteProduct(p)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <>
          <div className="filters" style={{ marginBottom: '12px' }}>
            {['all', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  className={`filter ${orderStatusFilter === st ? 'active' : ''}`}
                  onClick={() => setOrderStatusFilter(st)}
                >
                  {st}
                </button>
              )
            )}
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Order Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty">
                      No orders match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <b>{order.order_ref}</b>
                        <div className="muted">
                          {new Date(order.created_at).toLocaleDateString('en-IN')}
                        </div>
                      </td>
                      <td>
                        <b>{order.customer_name || `User #${order.user_id}`}</b>
                        <div className="muted">{order.customer_phone}</div>
                      </td>
                      <td>
                        {order.items?.map((i) => (
                          <div key={i.id}>
                            {i.product_name} ({i.size}, {i.colour}) × {i.quantity}
                          </div>
                        ))}
                      </td>
                      <td>
                        <b>₹{(order.final_amount_paise / 100).toLocaleString('en-IN')}</b>
                        <div className="muted">{order.payment_method}</div>
                      </td>
                      <td>
                        <select
                          className="filter-select"
                          value={order.payment_status}
                          onChange={(e) =>
                            handleOrderUpdate(order.id, 'payment_status', e.target.value)
                          }
                        >
                          <option value="pending">pending</option>
                          <option value="verification_pending">verification_pending</option>
                          <option value="paid">paid</option>
                          <option value="failed">failed</option>
                        </select>
                      </td>
                      <td>
                        <select
                          className="filter-select"
                          value={order.order_status}
                          onChange={(e) =>
                            handleOrderUpdate(order.id, 'order_status', e.target.value)
                          }
                        >
                          <option value="pending">pending</option>
                          <option value="confirmed">confirmed</option>
                          <option value="processing">processing</option>
                          <option value="shipped">shipped</option>
                          <option value="delivered">delivered</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn secondary sm"
                          onClick={() => openOrderDetails(order)}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'enquiries' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ref</th>
                <th>Customer</th>
                <th>Specs</th>
                <th>Brief &amp; Artwork</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty">
                    No custom enquiries yet.
                  </td>
                </tr>
              ) : (
                enquiries.map((enq) => (
                  <tr key={enq.id}>
                    <td>
                      <b>{enq.enquiry_ref}</b>
                      <div className="muted">
                        {new Date(enq.created_at).toLocaleDateString('en-IN')}
                      </div>
                    </td>
                    <td>
                      <b>{enq.name}</b>
                      <div className="muted">{enq.whatsapp}</div>
                      <a
                        href={buildWhatsAppUrl(
                          `Hi ${enq.name}, regarding your NanTee custom enquiry ${enq.enquiry_ref}:`,
                          enq.whatsapp?.replace(/[^\d]/g, '') || publicConfig?.whatsapp_number
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-btn"
                      >
                        WhatsApp ↗
                      </a>
                    </td>
                    <td>
                      Size: {enq.size}
                      <br />
                      Colour: {enq.colour}
                      <br />
                      Qty: {enq.quantity}
                    </td>
                    <td>
                      <div>{enq.brief}</div>
                      {enq.artwork_url && (
                        <a
                          href={resolveBackendUrl(enq.artwork_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-btn"
                        >
                          View artwork ({enq.artwork_filename}) ↗
                        </a>
                      )}
                    </td>
                    <td>
                      <select
                        className="filter-select"
                        value={enq.status}
                        onChange={(e) =>
                          handleEnquiryUpdate(enq.id, { status: e.target.value })
                        }
                      >
                        <option value="new">new</option>
                        <option value="reviewed">reviewed</option>
                        <option value="quoted">quoted</option>
                        <option value="in_production">in_production</option>
                        <option value="completed">completed</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Product Details & Photo Manager Modal */}
      {editingProduct && editForm && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingProduct(null);
          }}
        >
          <div className="modal-box" role="dialog" aria-modal="true" aria-label="Edit Product">
            <div className="drawer-head">
              <b>EDIT PRODUCT &amp; PHOTOS — {editingProduct.name}</b>
              <button
                type="button"
                className="close"
                onClick={() => setEditingProduct(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div style={{ marginTop: '16px' }}>
              <div className="eyebrow">Product Photos ({editingProduct.images?.length || 0})</div>
              <div className="photo-grid">
                {(editingProduct.images || []).map((img) => (
                  <div className="photo-card" key={img.id}>
                    <img src={resolveBackendUrl(img.image_url)} alt={editingProduct.name} />
                    <div className="photo-actions">
                      {img.is_primary ? (
                        <span className="badge confirmed">Primary</span>
                      ) : (
                        <button
                          type="button"
                          className="btn secondary sm"
                          onClick={() => handleSetPrimaryImage(editingProduct.id, img.id)}
                        >
                          Set Primary
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn danger sm"
                        onClick={() => handleDeleteProductImage(editingProduct.id, img.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <label className="field">
                Upload More Photos (PNG / JPG / WEBP, max 4 MB)
                <input
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,.webp,.gif"
                  disabled={uploadingPhotos}
                  onChange={handleUploadMorePhotos}
                />
              </label>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'end', marginBottom: '16px' }}>
                <label className="field" style={{ flex: 1, margin: 0 }}>
                  Add Photo by URL
                  <input
                    type="url"
                    value={editPhotoUrl}
                    onChange={(e) => setEditPhotoUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </label>
                <button
                  type="button"
                  className="btn secondary"
                  disabled={uploadingPhotos || !editPhotoUrl.trim()}
                  onClick={handleAddPhotoByUrl}
                >
                  Add URL
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveEditProduct} className="card-box">
              <b>PRODUCT DETAILS</b>
              <label className="field">
                Product Name
                <input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </label>
              <div className="variant-row">
                <label className="field">
                  Fit
                  <select
                    value={editForm.fit}
                    onChange={(e) => setEditForm({ ...editForm, fit: e.target.value })}
                  >
                    <option value="Oversized">Oversized</option>
                    <option value="Regular">Regular</option>
                  </select>
                </label>
                <label className="field">
                  Price (₹)
                  <input
                    type="number"
                    min="99"
                    value={editForm.price_rupees}
                    onChange={(e) => setEditForm({ ...editForm, price_rupees: e.target.value })}
                    required
                  />
                </label>
              </div>
              <div className="variant-row">
                <label className="field">
                  Fabric / GSM (clear to delete detail)
                  <input
                    value={editForm.fabric}
                    onChange={(e) => setEditForm({ ...editForm, fabric: e.target.value })}
                  />
                </label>
                <label className="field">
                  Badge Tag (clear to delete detail)
                  <input
                    value={editForm.tag}
                    onChange={(e) => setEditForm({ ...editForm, tag: e.target.value })}
                  />
                </label>
              </div>
              <label className="field">
                Print Text
                <textarea
                  rows={2}
                  value={editForm.print_text}
                  onChange={(e) => setEditForm({ ...editForm, print_text: e.target.value })}
                />
              </label>
              <label className="field">
                Colours (comma separated)
                <input
                  value={editForm.colours}
                  onChange={(e) => setEditForm({ ...editForm, colours: e.target.value })}
                />
              </label>
              <label className="field">
                Stock per Variant
                <input
                  type="number"
                  min="0"
                  value={editForm.stock_per_variant}
                  onChange={(e) =>
                    setEditForm({ ...editForm, stock_per_variant: e.target.value })
                  }
                />
              </label>
              <label className="field">
                Description (clear to delete detail)
                <textarea
                  rows={2}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </label>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="submit" className="btn" disabled={savingEdit}>
                  {savingEdit ? 'Saving…' : 'Save Details'}
                </button>
                <button
                  type="button"
                  className="btn danger"
                  onClick={() => handleDeleteProduct(editingProduct)}
                >
                  Delete Entire Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          <div className="modal-box" role="dialog" aria-modal="true" aria-label="Order Details">
            <div className="drawer-head">
              <div>
                <div className="eyebrow">Order Reference</div>
                <b>
                  {selectedOrder.order_ref} ({selectedOrder.order_uuid})
                </b>
              </div>
              <button
                type="button"
                className="close"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="detail-grid">
              <div className="card-box">
                <div className="eyebrow">Customer &amp; Delivery</div>
                <p style={{ marginBottom: '6px' }}>
                  <b>{selectedOrder.customer_name || selectedOrder.user?.full_name || 'Guest'}</b>
                  <br />
                  Phone: {selectedOrder.customer_phone || selectedOrder.user?.mobile || '—'}
                  <br />
                  Email: {selectedOrder.customer_email || selectedOrder.user?.email || '—'}
                </p>
                <p style={{ marginBottom: '8px' }}>
                  <b>Address:</b>
                  <br />
                  {selectedOrder.delivery_address || '—'}
                </p>
                <p className="muted">
                  Production: {selectedOrder.production_preference || 'Ready stock if available'}
                  <br />
                  Placed: {new Date(selectedOrder.created_at).toLocaleString('en-IN')}
                </p>
                {(selectedOrder.customer_phone || selectedOrder.user?.mobile) && (
                  <a
                    href={buildWhatsAppUrl(
                      `Hi ${selectedOrder.customer_name || ''}, update on your NanTee order ${selectedOrder.order_ref}:`,
                      (selectedOrder.customer_phone || selectedOrder.user?.mobile || '').replace(
                        /[^\d]/g,
                        ''
                      )
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn secondary sm"
                  >
                    Message Customer on WhatsApp ↗
                  </a>
                )}
              </div>

              <div className="card-box">
                <div className="eyebrow">Payment &amp; Status</div>
                <p>
                  Method: <b>{selectedOrder.payment_method}</b>
                  <br />
                  Items Subtotal: ₹{(selectedOrder.total_paise / 100).toLocaleString('en-IN')}
                  <br />
                  Shipping: ₹{(selectedOrder.shipping_paise / 100).toLocaleString('en-IN')}
                  <br />
                  Discount: ₹{(selectedOrder.discount_paise / 100).toLocaleString('en-IN')}
                  <br />
                  <b>
                    Final Total: ₹{(selectedOrder.final_amount_paise / 100).toLocaleString('en-IN')}
                  </b>
                </p>
                {selectedOrder.razorpay_order_id && (
                  <p className="muted">
                    Razorpay Order: {selectedOrder.razorpay_order_id}
                    <br />
                    Razorpay Payment: {selectedOrder.razorpay_payment_id || 'Pending'}
                  </p>
                )}

                <label className="field">
                  Payment Status
                  <select
                    value={selectedOrder.payment_status}
                    onChange={(e) =>
                      handleOrderUpdate(selectedOrder.id, 'payment_status', e.target.value)
                    }
                  >
                    <option value="pending">pending</option>
                    <option value="verification_pending">verification_pending</option>
                    <option value="paid">paid</option>
                    <option value="failed">failed</option>
                  </select>
                </label>
                <label className="field">
                  Order Status
                  <select
                    value={selectedOrder.order_status}
                    onChange={(e) =>
                      handleOrderUpdate(selectedOrder.id, 'order_status', e.target.value)
                    }
                  >
                    <option value="pending">pending</option>
                    <option value="confirmed">confirmed</option>
                    <option value="processing">processing</option>
                    <option value="shipped">shipped</option>
                    <option value="delivered">delivered</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Fit</th>
                    <th>Size</th>
                    <th>Colour</th>
                    <th>Unit Price</th>
                    <th>Qty</th>
                    <th>Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedOrder.items || []).map((item) => (
                    <tr key={item.id}>
                      <td>
                        <b>{item.product_name}</b>
                      </td>
                      <td>{item.fit || '—'}</td>
                      <td>{item.size || '—'}</td>
                      <td>{item.colour || '—'}</td>
                      <td>₹{(item.price_paise / 100).toLocaleString('en-IN')}</td>
                      <td>{item.quantity}</td>
                      <td>
                        <b>₹{((item.price_paise * item.quantity) / 100).toLocaleString('en-IN')}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminDashboard;
