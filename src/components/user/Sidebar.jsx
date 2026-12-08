import React from 'react';
import { Link } from 'react-router-dom';

function Sidebar({ activeCategory = 'All', onSelectCategory = null }) {
  const categories = [
    { name: 'Mens', icon: 'fa-male', count: 4 },
    { name: 'Womens', icon: 'fa-female', count: 3 },
    { name: 'Sportswear', icon: 'fa-heartbeat', count: 2 },
    { name: 'Kids', icon: 'fa-child', count: 1 },
    { name: 'Accessories', icon: 'fa-briefcase', count: 2 },
  ];

  const brands = [
    { name: 'Nike', count: 12 },
    { name: 'Under Armour', count: 8 },
    { name: 'Adidas', count: 15 },
    { name: 'Puma', count: 9 },
    { name: 'Gucci', count: 4 },
  ];

  return (
    <div className="left-sidebar">
      <h2>Category</h2>
      <div className="panel-group category-products" id="accordian">
        {categories.map((cat) => (
          <div className="panel panel-default" key={cat.name}>
            <div className="panel-heading">
              <h4 className="panel-title">
                {onSelectCategory ? (
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.name)}
                    className={`sidebar-cat-btn ${activeCategory === cat.name ? 'active-cat' : ''}`}
                  >
                    <span className="badge pull-right">{cat.count}</span>
                    <i className={`fa ${cat.icon}`} style={{ marginRight: '8px' }}></i>
                    {cat.name}
                  </button>
                ) : (
                  <Link to={`/shop?category=${cat.name}`}>
                    <span className="badge pull-right">{cat.count}</span>
                    <i className={`fa ${cat.icon}`} style={{ marginRight: '8px' }}></i>
                    {cat.name}
                  </Link>
                )}
              </h4>
            </div>
          </div>
        ))}
      </div>

      <div className="brands_products">
        <h2>Brands</h2>
        <div className="brands-name">
          <ul className="nav nav-pills nav-stacked">
            {brands.map((brand) => (
              <li key={brand.name}>
                <Link to={`/shop?search=${brand.name}`}>
                  <span className="pull-right">({brand.count})</span>
                  {brand.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="shipping text-center">
        <Link to="/shop">
          <img src="/user/images/home/shipping.jpg" alt="Free Shipping Banner" className="img-responsive" />
        </Link>
      </div>
    </div>
  );
}

export default Sidebar;
