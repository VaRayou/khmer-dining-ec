import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';

function CartSummary({ showCheckoutBtn = true }) {
  const { subtotal, shippingFee, grandTotal, cartCount } = useCart();

  return (
    <div className="cart-summary-box">
      <h3 className="summary-title">Order Summary</h3>
      <ul className="summary-list">
        <li>
          <span>Total Items</span>
          <strong>{cartCount}</strong>
        </li>
        <li>
          <span>Cart Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </li>
        <li>
          <span>Shipping Cost</span>
          <span>
            {shippingFee === 0 ? (
              <span className="text-success" style={{ fontWeight: 'bold' }}>
                FREE (Over $100)
              </span>
            ) : (
              `$${shippingFee.toFixed(2)}`
            )}
          </span>
        </li>
        <li className="summary-divider"></li>
        <li className="summary-total">
          <span>Grand Total</span>
          <span className="total-amount">${grandTotal.toFixed(2)}</span>
        </li>
      </ul>

      {showCheckoutBtn && (
        <div className="summary-actions">
          <Link
            to="/checkout"
            className="btn btn-default check_out"
            style={{ width: '100%', textAlign: 'center', margin: '15px 0 0' }}
          >
            <i className="fa fa-credit-card"></i> Proceed to Checkout
          </Link>
          <Link
            to="/shop"
            className="btn-continue-shopping"
            style={{ display: 'block', textAlign: 'center', marginTop: '12px' }}
          >
            <i className="fa fa-arrow-left"></i> Continue Shopping
          </Link>
        </div>
      )}
    </div>
  );
}

export default CartSummary;

