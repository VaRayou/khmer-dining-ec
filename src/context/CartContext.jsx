import React, { createContext, useContext, useState, useEffect } from 'react';
import { settingsService, DEFAULT_SETTINGS } from '../services/settingsService';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'eshopper_cart';

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [notification, setNotification] = useState(null);
  const [restaurantSettings, setRestaurantSettings] = useState(() => settingsService.getCachedSync() || DEFAULT_SETTINGS);
  const [includeCutlery, setIncludeCutlery] = useState(() => {
    try {
      const saved = localStorage.getItem('yeak_include_cutlery');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [kitchenNote, setKitchenNote] = useState(() => {
    try {
      return localStorage.getItem('yeak_kitchen_note') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('yeak_include_cutlery', String(includeCutlery));
    } catch {
      // Ignore storage error
    }
  }, [includeCutlery]);

  useEffect(() => {
    try {
      localStorage.setItem('yeak_kitchen_note', kitchenNote);
    } catch {
      // Ignore storage error
    }
  }, [kitchenNote]);

  useEffect(() => {
    let alive = true;
    settingsService.getSettings().then((s) => { if (alive && s) setRestaurantSettings(s); });
    const unsub = settingsService.subscribe((s) => { if (alive && s) setRestaurantSettings(s); });
    return () => { alive = false; unsub(); };
  }, []);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  // Show a quick feedback toast
  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  const addToCart = (product, quantity = 1) => {
    const qty = Math.max(1, Number(quantity) || 1);
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prevCart];
        const newQty = updated[existingIndex].quantity + qty;
        // Check stock
        const maxQty = product.stock || 99;
        updated[existingIndex].quantity = Math.min(newQty, maxQty);
        return updated;
      }
      return [...prevCart, { product, quantity: qty }];
    });
    showNotification(`"${product.name}" added to cart!`);
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.product.id === productId) {
          const maxStock = item.product.stock || 99;
          const clamped = Math.min(Math.max(1, newQuantity), maxStock);
          return { ...item, quantity: clamped };
        }
        return item;
      })
    );
  };

  const removeFromCart = (productId) => {
    setCart((prevCart) => {
      const itemToRemove = prevCart.find((i) => i.product.id === productId);
      if (itemToRemove) {
        showNotification(`Removed "${itemToRemove.product.name}" from cart`, 'info');
      }
      return prevCart.filter((item) => item.product.id !== productId);
    });
  };

  const clearCart = () => {
    setCart([]);
    setKitchenNote('');
  };

  // Calculations driven live by Admin Restaurant Settings
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const feeRule = Number(restaurantSettings?.delivery?.deliveryFee ?? 10);
  const freeOverRule = Number(restaurantSettings?.delivery?.freeDeliveryOver ?? 100);
  const shippingFee = cart.length === 0 ? 0 : (freeOverRule > 0 && subtotal >= freeOverRule ? 0 : feeRule);
  const grandTotal = subtotal + shippingFee;

  const value = {
    cart,
    cartCount,
    subtotal,
    shippingFee,
    grandTotal,
    restaurantSettings,
    notification,
    includeCutlery,
    setIncludeCutlery,
    kitchenNote,
    setKitchenNote,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    showNotification,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

