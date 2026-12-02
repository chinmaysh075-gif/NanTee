import React, { useContext } from 'react';
import { CartContext } from '../context/CartContext';

function Toast() {
  const { toastMsg, toastVisible } = useContext(CartContext);

  return (
    <div
      className={`toast ${toastVisible ? 'show' : ''}`}
      id="toast"
      role="status"
      aria-live="polite"
    >
      {toastMsg}
    </div>
  );
}

export default Toast;
