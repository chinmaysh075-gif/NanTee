import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { buildWhatsAppUrl, cleanPhone, DEFAULT_UPI_ID, DEFAULT_UPI_NAME } from '../utils/nantee';

function CheckoutPage() {
  const { cart, cartTotal, clearCart, showToast, publicConfig } = useContext(CartContext);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    mobile: '',
    house: '',
    street: '',
    area: '',
    city: '',
    state: '',
    pin_code: '',
    production_preference: 'Ready stock if available',
    payment_preference: 'UPI',
  });
  const [loading, setLoading] = useState(false);
  const [upiOrder, setUpiOrder] = useState(null);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        full_name: prev.full_name || user.full_name || '',
        email: prev.email || user.email || '',
        mobile: prev.mobile || user.mobile || '',
      }));
    }
  }, [user]);

  const upiId = publicConfig?.upi_id || DEFAULT_UPI_ID;
  const upiName = publicConfig?.upi_name || DEFAULT_UPI_NAME;
  const waNumber = publicConfig?.whatsapp_number || '918095124534';

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const loadRazorpay = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Your cart is empty.');
      return;
    }

    const phone = cleanPhone(form.mobile);
    if (!phone) {
      showToast('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    const deliveryAddress = [form.house, form.street, form.area, form.city, form.state, form.pin_code]
      .filter(Boolean)
      .join(', ');

    if (deliveryAddress.length < 10) {
      showToast('Please complete your full delivery address.');
      return;
    }

    setLoading(true);
    const items = cart.map((c) => ({
      variant_id: c.variant_id,
      quantity: c.qty,
    }));

    try {
      if (form.payment_preference === 'RAZORPAY') {
        const res = await api.post('/payments/create-order', {
          items,
          customer_name: form.full_name.trim(),
          customer_phone: phone,
          customer_email: form.email.trim(),
          delivery_address: deliveryAddress,
          production_preference: form.production_preference,
        });
        const { razorpay_order_id, razorpay_key_id, amount_paise, order_uuid, order_ref } = res.data;
        const ok = await loadRazorpay();
        if (!ok) {
          showToast('Failed to load Razorpay script.');
          setLoading(false);
          return;
        }
        const options = {
          key: razorpay_key_id,
          amount: amount_paise,
          currency: 'INR',
          name: 'NanTee',
          description: `Order ${order_ref}`,
          order_id: razorpay_order_id,
          handler: async function (response) {
            try {
              await api.post('/payments/verify', response);
              clearCart();
              navigate('/payment/success', { state: { orderId: order_ref || order_uuid } });
            } catch {
              navigate('/payment/failure');
            }
          },
          prefill: {
            name: form.full_name,
            email: form.email,
            contact: phone,
          },
          notes: { order_uuid },
          theme: { color: '#171717' },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        setLoading(false);
        return;
      }

      const res = await api.post('/orders/', {
        items,
        customer_name: form.full_name.trim(),
        customer_phone: phone,
        customer_email: form.email.trim(),
        delivery_address: deliveryAddress,
        production_preference: form.production_preference,
        payment_method: form.payment_preference,
      });

      const order = res.data;
      const lines = cart
        .map((x) => `${x.name} | ${x.color} | ${x.fit} | ${x.size} | Qty ${x.qty} | ₹${x.price * x.qty}`)
        .join('\n');
      const total = order.final_amount_paise / 100;
      const baseMsg = `NanTee order ${order.order_ref}\n${lines}\nSubtotal: ₹${total}\nProduction: ${form.production_preference}\nCustomer: ${form.full_name.trim()}\nPhone: +91${phone}\nAddress: ${deliveryAddress}`;

      clearCart();
      if (form.payment_preference === 'UPI') {
        setUpiOrder({ ...order, total, baseMsg });
        showToast(`Order ${order.order_ref} placed! Complete UPI payment.`);
      } else {
        navigate('/payment/success', {
          state: {
            orderId: order.order_ref,
            paymentMethod: 'COD',
            waUrl: buildWhatsAppUrl(
              `${baseMsg}\nPayment: Cash on delivery\nPlease confirm availability and dispatch timeline.`,
              waNumber
            ),
          },
        });
      }
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Could not create order.');
    } finally {
      setLoading(false);
    }
  };

  if (upiOrder) {
    const upiLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=${upiOrder.total}&cu=INR&tn=${encodeURIComponent('NanTee ' + upiOrder.order_ref)}`;
    const waPaidUrl = buildWhatsAppUrl(
      `${upiOrder.baseMsg}\nPayment: Paid via UPI ₹${upiOrder.total} (ref ${upiOrder.order_ref}). I'm attaching the payment screenshot in this chat.`,
      waNumber
    );
    return (
      <section>
        <div className="eyebrow">Step 2 of 2</div>
        <h2>Complete UPI Payment</h2>
        <div className="upi-panel" style={{ maxWidth: '480px' }}>
          <b>ORDER REF: {upiOrder.order_ref}</b>
          <div className="upi-amount">Amount: ₹{upiOrder.total.toLocaleString('en-IN')}</div>
          <a className="btn" href={upiLink} style={{ width: '100%' }}>
            Pay with UPI app ↗
          </a>
          <div className="upi-id" style={{ marginTop: '14px' }}>
            UPI ID: <b>{upiId}</b>{' '}
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                navigator.clipboard?.writeText(upiId);
                showToast('UPI ID copied');
              }}
            >
              Copy
            </button>
          </div>
          <a
            href={waPaidUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn secondary"
            style={{ width: '100%', marginTop: '14px' }}
            onClick={() => api.post(`/orders/${upiOrder.order_uuid}/upi-submitted`).catch(() => {})}
          >
            I&apos;ve paid — send screenshot on WhatsApp
          </a>
          <div style={{ marginTop: '12px', textAlign: 'center' }}>
            <Link to="/payment/success" state={{ orderId: upiOrder.order_ref }} className="link-btn">
              Continue to order confirmation →
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="eyebrow">Pan-India Delivery</div>
      <h2>Checkout</h2>
      {cart.length === 0 ? (
        <div className="card-box">
          <p className="empty">Your bag is empty.</p>
          <div style={{ textAlign: 'center' }}>
            <Link className="btn" to="/shop">
              Shop tees
            </Link>
          </div>
        </div>
      ) : (
        <div className="two-col">
          <form onSubmit={handleSubmit} className="card-box">
            <label className="field">
              Full name
              <input name="full_name" value={form.full_name} onChange={handleChange} required />
            </label>
            <label className="field">
              Email
              <input type="email" name="email" value={form.email} onChange={handleChange} />
            </label>
            <label className="field">
              WhatsApp / Mobile number
              <input
                name="mobile"
                placeholder="10-digit mobile number"
                value={form.mobile}
                onChange={handleChange}
                required
              />
            </label>
            <label className="field">
              House / Flat number
              <input name="house" value={form.house} onChange={handleChange} required />
            </label>
            <label className="field">
              Street
              <input name="street" value={form.street} onChange={handleChange} required />
            </label>
            <label className="field">
              Area / Landmark
              <input name="area" value={form.area} onChange={handleChange} />
            </label>
            <div className="variant-row">
              <label className="field">
                City
                <input name="city" value={form.city} onChange={handleChange} required />
              </label>
              <label className="field">
                State
                <input name="state" value={form.state} onChange={handleChange} required />
              </label>
            </div>
            <label className="field">
              PIN code
              <input name="pin_code" value={form.pin_code} onChange={handleChange} required />
            </label>
            <label className="field">
              Production preference
              <select
                name="production_preference"
                value={form.production_preference}
                onChange={handleChange}
              >
                <option value="Ready stock if available">Ready stock if available</option>
                <option value="Made to order">Made to order</option>
              </select>
            </label>
            <label className="field">
              Payment preference
              <select name="payment_preference" value={form.payment_preference} onChange={handleChange}>
                <option value="UPI">Pay now via UPI</option>
                <option value="COD">Cash on Delivery</option>
                {publicConfig?.razorpay_enabled && (
                  <option value="RAZORPAY">Razorpay (Card / UPI / Netbanking)</option>
                )}
              </select>
            </label>
            <button className="btn" type="submit" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Processing…' : `Place Order · ₹${cartTotal.toLocaleString('en-IN')}`}
            </button>
          </form>

          <div className="card-box">
            <b>ORDER SUMMARY</b>
            {cart.map((item) => (
              <div className="cart-item" key={`${item.id}-${item.size}-${item.color}`}>
                <div>
                  <b>{item.name}</b>
                  <small>
                    {item.fit} · {item.color} · Size {item.size} · Qty {item.qty}
                  </small>
                </div>
                <b>₹{(item.price * item.qty).toLocaleString('en-IN')}</b>
              </div>
            ))}
            <div className="total">
              <span>Total</span>
              <span>₹{cartTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default CheckoutPage;
