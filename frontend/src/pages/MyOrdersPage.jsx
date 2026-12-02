import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

function MyOrdersPage() {
  const { user, loading: authLoading } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    api
      .get('/orders/my-orders')
      .then((res) => setOrders(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading || loading) {
    return (
      <section>
        <p className="muted">Loading orders…</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section>
        <div className="auth-card">
          <div className="eyebrow">Order History</div>
          <h2>Sign in to view your orders</h2>
          <p>Orders placed while signed in appear here automatically.</p>
          <Link className="btn" to="/login">
            Sign In
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="eyebrow">Order History</div>
      <h2>My Orders</h2>
      {orders.length === 0 ? (
        <div className="card-box">
          <p className="empty">You haven&apos;t placed any orders yet.</p>
          <div style={{ textAlign: 'center' }}>
            <Link className="btn" to="/shop">
              Browse tees
            </Link>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {orders.map((order) => (
            <div className="card-box" key={order.id}>
              <div className="head" style={{ marginBottom: '12px' }}>
                <div>
                  <b>Order {order.order_ref}</b>
                  <div className="muted">
                    {new Date(order.created_at).toLocaleString('en-IN')} · {order.payment_method}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <span className={`badge ${order.payment_status}`}>
                    Payment: {order.payment_status}
                  </span>
                  <span className={`badge ${order.order_status}`}>
                    Status: {order.order_status}
                  </span>
                </div>
              </div>
              {order.items?.map((item) => (
                <div className="cart-item" key={item.id}>
                  <div>
                    <b>{item.product_name || `Product #${item.product_id}`}</b>
                    <small>
                      {item.fit} · {item.colour} · Size {item.size} · Qty {item.quantity}
                    </small>
                  </div>
                  <b>₹{((item.price_paise * item.quantity) / 100).toLocaleString('en-IN')}</b>
                </div>
              ))}
              <div className="total" style={{ paddingBottom: 0 }}>
                <span>Total</span>
                <span>₹{(order.final_amount_paise / 100).toLocaleString('en-IN')}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default MyOrdersPage;
