import React, { createContext, useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { DEFAULT_UPI_ID, DEFAULT_UPI_NAME, NANTEE_WHATSAPP } from '../utils/nantee';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('nanteeCart') || '[]');
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef(null);

  const [publicConfig, setPublicConfig] = useState({
    upi_id: DEFAULT_UPI_ID,
    upi_name: DEFAULT_UPI_NAME,
    whatsapp_number: NANTEE_WHATSAPP,
    razorpay_enabled: false,
  });

  useEffect(() => {
    api.get('/config/public')
      .then((res) => setPublicConfig(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('nanteeCart', JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastVisible(false), 2800);
  }, []);

  const openCart = useCallback(() => {
    setIsCartOpen(true);
    document.body.style.overflow = 'hidden';
  }, []);

  const closeCart = useCallback(() => {
    setIsCartOpen(false);
    document.body.style.overflow = '';
  }, []);

  const addItem = useCallback((item) => {
    setCart((prev) => {
      const existing = prev.find(
        (i) => i.id === item.id && i.size === item.size && i.color === item.color
      );
      if (existing) {
        return prev.map((i) =>
          i.id === item.id && i.size === item.size && i.color === item.color
            ? { ...i, qty: i.qty + (item.qty || 1), variant_id: item.variant_id || i.variant_id }
            : i
        );
      }
      return [...prev, { ...item, qty: item.qty || 1 }];
    });
  }, []);

  const removeItem = useCallback((id, size, color) => {
    setCart((prev) => prev.filter((i) => !(i.id === id && i.size === size && i.color === color)));
  }, []);

  const updateItem = useCallback((id, size, color, updates) => {
    setCart((prev) =>
      prev.map((i) =>
        i.id === id && i.size === size && i.color === color ? { ...i, ...updates } : i
      )
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const cartTotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addItem,
        removeItem,
        updateItem,
        clearCart,
        cartCount,
        cartTotal,
        isCartOpen,
        openCart,
        closeCart,
        toastMsg,
        toastVisible,
        showToast,
        publicConfig,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
