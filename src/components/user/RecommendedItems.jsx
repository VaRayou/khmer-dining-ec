import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';

function RecommendedItems({ products = [] }) {
  const { addToCart } = useCart();
  const recommended = products.filter((p) => p.isRecommended).slice(0, 3);

  if (recommended.length === 0) return null;

  return (
    <div className="recommended_items">
      <h2 className="title text-center">Recommended Items</h2>

      <div className="row">
        {recommended.map((item) => (
          <div className="col-sm-4 col-xs-6" key={item.id}>
            <div className="product-image-wrapper">
              <div className="single-products">
                <div className="productinfo text-center">
                  <Link to={`/shop/${item.id}`}>
                    <img
                      src={item.image}
                      alt={item.name}
                      style={{ height: '200px', objectFit: 'cover' }}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/user/images/home/product1.jpg';
                      }}
                    />
                  </Link>
                  <h2>${item.price}</h2>
                  <p>
                    <Link to={`/shop/${item.id}`} style={{ color: '#696763' }}>
                      {item.name}
                    </Link>
                  </p>
                  <button
                    type="button"
                    onClick={() => addToCart(item, 1)}
                    className="btn btn-default add-to-cart"
                  >
                    <i className="fa fa-shopping-cart"></i> Add to cart
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default RecommendedItems;
