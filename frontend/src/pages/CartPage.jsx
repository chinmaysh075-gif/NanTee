import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';

function CartPage() {
  const { cart, removeItem, updateItem, cartTotal } = useContext(CartContext);

  const handleQtyChange = (id, size, colour, delta) => {
    const item = cart.find((i) => i.id === id && i.size === size && i.color === colour);
    if (!item) return;
    const newQty = item.qty + delta;
    if (newQty < 1) {
      removeItem(id, size, colour);
    } else {
      updateItem(id, size, colour, { qty: newQty });
    }
  };

  return (
    <section>
      <div className="eyebrow">Shopping Bag</div>
      <h2>Your Bag</h2>
      {cart.length === 0 ? (
        <div className="card-box">
          <p className="empty">Your bag is empty. Find a tee you love.</p>
          <div style={{ textAlign: 'center' }}>
            <Link className="btn" to="/shop">
              Explore tees
            </Link>
          </div>
        </div>
      ) : (
        <div className="card-box" style={{ maxWidth: '720px' }}>
          {cart.map((item) => (
            <div className="cart-item" key={`${item.id}-${item.size}-${item.color}`}>
              <div>
                <b>{item.name}</b>
                <small>
                  {item.fit} · {item.color} · Size {item.size}
                </small>
                <div className="qty">
                  <button
                    type="button"
                    onClick={() => handleQtyChange(item.id, item.size, item.color, -1)}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span>{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => handleQtyChange(item.id, item.size, item.color, 1)}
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
          ))}
          <div className="total">
            <span>Subtotal</span>
            <span>₹{cartTotal.toLocaleString('en-IN')}</span>
          </div>
          <Link className="btn" to="/checkout" style={{ width: '100%' }}>
            Proceed to Checkout
          </Link>
        </div>
      )}
    </section>
  );
}

export default CartPage;
