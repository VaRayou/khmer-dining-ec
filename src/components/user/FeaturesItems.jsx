import React from 'react';
import ProductCard from '../shop/ProductCard';

function FeaturesItems({ products = [] }) {
  const displayProducts = products.filter((p) => p.isFeatured).slice(0, 6);

  return (
    <div className="features_items">
      <h2 className="title text-center">Featured Items</h2>
      <div className="row">
        {displayProducts.length === 0 ? (
          <div className="col-xs-12 text-center" style={{ padding: '20px 0' }}>
            <p>No featured products available.</p>
          </div>
        ) : (
          displayProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))
        )}
      </div>
    </div>
  );
}

export default FeaturesItems;
