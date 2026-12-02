import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { buildWhatsAppUrl, cleanPhone, DEFAULT_UPI_ID, DEFAULT_UPI_NAME } from '../utils/nantee';

function CartDrawer() {
  const {
    cart,
    cartTotal,
    isCartOpen,
    closeCart,
    removeItem,
    updateItem,
    clearCart,
    showToast,
    publicConfig,
  } = useContext(CartContext);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [production, setProduction] = useState('Ready stock if available');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [invalid, setInvalid] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);

  useEffect(() => {
    if (user) {
      setBuyerName((prev) => prev || user.full_name || '');
      setBuyerPhone((prev) => prev || user.mobile || '');
    }
  }, [user]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isCartOpen) closeCart();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isCartOpen, closeCart]);

  const upiId = publicConfig?.upi_id || DEFAULT_UPI_ID;
  const upiName = publicConfig?.upi_name || DEFAULT_UPI_NAME;
  const waNumber = publicConfig?.whatsapp_number || '918095124534';

  const handleQty = (item, delta) => {
    const nextQty = item.qty + delta;
    if (nextQty < 1) {
      removeItem(item.id, item.size, item.color);
    } else {
      updateItem(item.id, item.size, item.color, { qty: nextQty });
    }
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

  const handlePlaceOrder = async () => {
    if (!cart.length) {
      showToast('Your bag is empty.');
      return;
    }
    const phone = cleanPhone(buyerPhone);
    const nextInvalid = {
      name: !buyerName.trim(),
      phone: !phone,
      address: buyerAddress.trim().length < 10,
    };
    setInvalid(nextInvalid);

    if (Object.values(nextInvalid).some(Boolean)) {
      if (buyerPhone && !phone) {
        showToast('Please enter a valid 10-digit Indian mobile number.');
      } else {
        showToast('Please complete your name, WhatsApp number and full delivery address.');
      }
      return;
    }

    const itemsPayload = cart.map((c) => ({
      variant_id: c.variant_id,
      quantity: c.qty,
    }));

    setSubmitting(true);
    try {
      if (paymentMethod === 'RAZORPAY') {
        const res = await api.post('/payments/create-order', {
          items: itemsPayload,
          customer_name: buyerName.trim(),
          customer_phone: phone,
          customer_email: user?.email || '',
          delivery_address: buyerAddress.trim(),
          production_preference: production,
        });
        const { razorpay_order_id, razorpay_key_id, amount_paise, order_uuid, order_ref } = res.data;
        const ok = await loadRazorpay();
        if (!ok) {
          showToast('Failed to load Razorpay checkout.');
          setSubmitting(false);
          return;
        }
        const rzp = new window.Razorpay({
          key: razorpay_key_id,
          amount: amount_paise,
          currency: 'INR',
          name: 'NanTee',
          description: `Order ${order_ref}`,
          order_id: razorpay_order_id,
          handler: async (response) => {
            try {
              await api.post('/payments/verify', response);
              clearCart();
              closeCart();
              navigate('/payment/success', { state: { orderId: order_ref || order_uuid } });
            } catch {
              closeCart();
              navigate('/payment/failure');
            }
          },
          prefill: {
            name: buyerName.trim(),
            email: user?.email || '',
            contact: phone,
          },
          theme: { color: '#171717' },
        });
        rzp.open();
        setSubmitting(false);
        return;
      }

      // UPI or COD order persisted in Flask backend
      const res = await api.post('/orders/', {
        items: itemsPayload,
        customer_name: buyerName.trim(),
        customer_phone: phone,
        customer_email: user?.email || '',
        delivery_address: buyerAddress.trim(),
        production_preference: production,
        payment_method: paymentMethod,
      });

      const created = res.data;
      const lines = cart
        .map((x) => `${x.name} | ${x.color} | ${x.fit} | ${x.size} | Qty ${x.qty} | ₹${x.price * x.qty}`)
        .join('\n');
      const total = created.final_amount_paise / 100;
      const baseMsg = `NanTee order ${created.order_ref}\n${lines}\nSubtotal: ₹${total}\nProduction: ${production}\nCustomer: ${buyerName.trim()}\nPhone: +91${phone}\nAddress: ${buyerAddress.trim()}`;

      if (paymentMethod === 'UPI') {
        setLastOrder({
          ...created,
          total,
          baseMsg,
        });
        clearCart();
        showToast(`Order ${created.order_ref} placed! Complete UPI payment below.`);
      } else {
        clearCart();
        closeCart();
        showToast(`COD Order ${created.order_ref} confirmed!`);
        navigate('/payment/success', {
          state: {
            orderId: created.order_ref,
            paymentMethod: 'COD',
            waUrl: buildWhatsAppUrl(
              `${baseMsg}\nPayment: Cash on delivery\nPlease confirm availability, shipping and final payable amount.`,
              waNumber
            ),
          },
        });
      }
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Could not place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyUpi = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(upiId).then(
        () => showToast('UPI ID copied'),
        () => showToast(upiId)
      );
    } else {
      showToast(upiId);
    }
  };

  const handleSentPaidMsg = async () => {
    if (!lastOrder) {
      showToast('Please place your order first.');
      return;
    }
    try {
      await api.post(`/orders/${lastOrder.order_uuid}/upi-submitted`);
    } catch {
      // non-blocking
    }
    const url = buildWhatsAppUrl(
      `${lastOrder.baseMsg}\nPayment: Paid via UPI ₹${lastOrder.total} (ref ${lastOrder.order_ref}). I'm attaching the payment screenshot in this chat.\nPlease confirm my order.`,
      waNumber
    );
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const upiLink = lastOrder
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=${lastOrder.total}&cu=INR&tn=${encodeURIComponent('NanTee ' + lastOrder.order_ref)}`
    : '#';

  return (
    <div
      className={`overlay ${isCartOpen ? 'open' : ''}`}
      id="cartOverlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCart();
      }}
    >
      <div className="drawer" role="dialog" aria-modal="true" aria-label="Shopping bag">
        <div className="drawer-head">
          <b>YOUR BAG</b>
          <button className="close" onClick={closeCart} aria-label="Close bag">
            ×
          </button>
        </div>

        <div id="cartItems">
          {cart.length ? (
            cart.map((item) => (
              <div className="cart-item" key={`${item.id}-${item.size}-${item.color}`}>
                <div>
                  <b>{item.name}</b>
                  <small>
                    {item.fit} · {item.color} · Size {item.size}
                  </small>
                  <div className="qty">
                    <button
                      type="button"
                      onClick={() => handleQty(item, -1)}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span>{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => handleQty(item, 1)}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <b>₹{(item.price * item.qty).toLocaleString('en-IN')}</b>
                  <br />
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => removeItem(item.id, item.size, item.color)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="empty">Your bag is empty. Find a tee you love.</div>
          )}
        </div>

        <div className="total">
          <span>Subtotal</span>
          <span id="subtotal">₹{cartTotal.toLocaleString('en-IN')}</span>
        </div>

        {cart.length > 0 && (
          <>
            <label className="field">
              Production preference
              <select value={production} onChange={(e) => setProduction(e.target.value)}>
                <option value="Ready stock if available">Ready stock if available</option>
                <option value="Made to order">Made to order</option>
              </select>
            </label>

            <label className="field">
              Full name
              <input
                autoComplete="name"
                placeholder="Your name"
                className={invalid.name ? 'invalid' : ''}
                value={buyerName}
                onChange={(e) => {
                  setBuyerName(e.target.value);
                  setInvalid((p) => ({ ...p, name: false }));
                }}
              />
            </label>

            <label className="field">
              WhatsApp number
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="10-digit mobile number"
                className={invalid.phone ? 'invalid' : ''}
                value={buyerPhone}
                onChange={(e) => {
                  setBuyerPhone(e.target.value);
                  setInvalid((p) => ({ ...p, phone: false }));
                }}
              />
            </label>

            <label className="field">
              Delivery address
              <textarea
                rows={3}
                autoComplete="street-address"
                placeholder="House, street, city, state and PIN code"
                className={invalid.address ? 'invalid' : ''}
                value={buyerAddress}
                onChange={(e) => {
                  setBuyerAddress(e.target.value);
                  setInvalid((p) => ({ ...p, address: false }));
                }}
              />
            </label>

            <label className="field">
              Payment preference
              <select
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value);
                  if (e.target.value !== 'UPI') setLastOrder(null);
                }}
              >
                <option value="UPI">Pay now via UPI</option>
                <option value="COD">Cash on delivery (subject to availability)</option>
                {publicConfig?.razorpay_enabled && (
                  <option value="RAZORPAY">Pay online (Razorpay Card / UPI / Netbanking)</option>
                )}
              </select>
            </label>

            <button
              type="button"
              className="btn"
              style={{ width: '100%' }}
              disabled={submitting}
              onClick={handlePlaceOrder}
            >
              {submitting ? 'Placing order…' : 'Place order'}
            </button>

            <div style={{ marginTop: '10px', textAlign: 'center' }}>
              <Link to="/checkout" onClick={closeCart} className="link-btn">
                Or open full checkout page →
              </Link>
            </div>
          </>
        )}

        {lastOrder && (
          <div className="upi-panel">
            <b>COMPLETE YOUR PAYMENT (REF: {lastOrder.order_ref})</b>
            <div className="upi-amount">
              Amount: <span>₹{Number(lastOrder.total).toLocaleString('en-IN')}</span>
            </div>
            <a className="btn" href={upiLink} style={{ width: '100%', textAlign: 'center' }}>
              Pay with UPI app ↗
            </a>
            <p className="hint">
              On a phone this opens GPay, PhonePe, Paytm or any UPI app. Pay directly to the UPI ID below.
            </p>
            <div className="upi-id">
              UPI ID: <b>{upiId}</b>{' '}
              <button type="button" className="link-btn" onClick={handleCopyUpi}>
                Copy
              </button>
            </div>
            <button
              type="button"
              className="btn secondary"
              style={{ width: '100%', marginTop: '12px' }}
              onClick={handleSentPaidMsg}
            >
              I&apos;ve paid — send screenshot on WhatsApp
            </button>
            <p className="hint">
              Your order is saved and confirmed once we verify the payment.
            </p>
          </div>
        )}

        <p className="hint" style={{ marginTop: '14px' }}>
          No card details are collected on this site unless you choose Razorpay. UPI payments go directly to NanTee and are verified before dispatch.
        </p>
      </div>
    </div>
  );
}

export default CartDrawer;
