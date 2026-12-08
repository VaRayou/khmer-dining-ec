import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';

function CategoryTab({ products = [] }) {
  const [activeTab, setActiveTab] = useState('Mens');
  const { addToCart } = useCart();

  const tabs = ['Mens', 'Womens', 'Sportswear', 'Kids', 'Accessories'];

  const filteredProducts = products
    .filter((p) => p.category.toLowerCase() === activeTab.toLowerCase())
    .slice(0, 4);

  return (
    <div className="category-tab">
      <div className="col-sm-12">
        <ul className="nav nav-tabs">
          {tabs.map((tab) => (
            <li key={tab} className={activeTab === tab ? 'active' : ''}>
              <a
                href={`#${tab.toLowerCase()}`}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab(tab);
                }}
              >
                {tab}
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="tab-content">
        <div className="tab-pane fade active in">
          <div className="row">
            {filteredProducts.length === 0 ? (
              <div className="col-xs-12 text-center" style={{ padding: '30px 0' }}>
                <p>No products available for {activeTab}.</p>
              </div>
            ) : (
              filteredProducts.map((prod) => (
                <div className="col-sm-3 col-xs-6" key={prod.id}>
                  <div className="product-image-wrapper">
                    <div className="single-products">
                      <div className="productinfo text-center">
                        <Link to={`/shop/${prod.id}`}>
                          <img
                            src={prod.image}
                            alt={prod.name}
                            style={{ height: '180px', objectFit: 'cover' }}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '/user/images/home/product1.jpg';
                            }}
                          />
                        </Link>
                        <h2>${prod.price}</h2>
                        <p>
                          <Link to={`/shop/${prod.id}`} style={{ color: '#696763' }}>
                            {prod.name}
                          </Link>
                        </p>
                        <button
                          type="button"
                          onClick={() => addToCart(prod, 1)}
                          className="btn btn-default add-to-cart"
                        >
                          <i className="fa fa-shopping-cart"></i> Add to cart
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CategoryTab;
