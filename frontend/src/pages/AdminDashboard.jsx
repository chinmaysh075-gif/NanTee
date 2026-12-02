import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { resolveBackendUrl } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import { buildWhatsAppUrl } from '../utils/nantee';

const DEFAULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

function AdminDashboard() {
  const { user, loading: authLoading } = useContext(AuthContext);
  const { showToast, publicConfig } = useContext(CartContext);

  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [newProduct, setNewProduct] = useState({
    name: '',
    fit: 'Oversized',
    fabric: '220 GSM cotton',
    price_rupees: '699',
    tag: 'NEW DROP',
    print_text: '',
    description: '',
    colours: 'Black, White, Olive',
    stock_per_variant: '20',
  });
  const [creating, setCreating] = useState(false);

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

  const handleOrderUpdate = async (orderId, field, value) => {
    try {
      const res = await api.patch(`/admin/orders/${orderId}`, { [field]: value });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data : o)));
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

    setCreating(true);
    try {
      const res = await api.post('/products/', {
        name: newProduct.name.trim(),
        fit: newProduct.fit,
        fabric: newProduct.fabric.trim(),
        price_paise: pricePaise,
        tag: newProduct.tag.trim() || null,
        print_text: newProduct.print_text.trim() || null,
        description: newProduct.description.trim() || null,
        variants,
      });
      setProducts((prev) => [...prev, res.data]);
      setNewProduct({
        name: '',
        fit: 'Oversized',
        fabric: '220 GSM cotton',
        price_rupees: '699',
        tag: 'NEW DROP',
        print_text: '',
        description: '',
        colours: 'Black, White, Olive',
        stock_per_variant: '20',
      });
      showToast('Product created!');
      loadAll();
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Failed to create product.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    try {
      await api.delete(`/products/${productId}`);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      showToast('Product deleted.');
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Could not delete product.');
    }
  };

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
          className={`filter ${tab === 'overview' ? 'active' : ''}`}
          onClick={() => setTab('overview')}
        >
          Overview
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
          className={`filter ${tab === 'products' ? 'active' : ''}`}
          onClick={() => setTab('products')}
        >
          Products ({products.length})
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

      {tab === 'orders' && (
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
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty">
                    No orders yet.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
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
                      <div className="muted">{order.delivery_address}</div>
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
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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

      {tab === 'products' && (
        <div className="two-col">
          <form className="card-box" onSubmit={handleCreateProduct}>
            <b>ADD NEW PRODUCT</b>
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
              Tee Graphic Print Text (optional)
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
              {creating ? 'Creating…' : 'Create Product'}
            </button>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Fit</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <b>{p.name}</b>
                      {p.tag && <div className="muted">{p.tag}</div>}
                    </td>
                    <td>{p.fit}</td>
                    <td>₹{(p.price_paise / 100).toLocaleString('en-IN')}</td>
                    <td>{p.stock}</td>
                    <td>
                      <button
                        type="button"
                        className="btn danger sm"
                        onClick={() => handleDeleteProduct(p.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminDashboard;
