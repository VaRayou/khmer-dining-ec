import React from 'react';
import { Link } from 'react-router-dom';

function Slider() {
  return (
    <section id="slider">
      <div className="container">
        <div className="row">
          <div className="col-sm-12">
            <div id="slider-carousel" className="carousel slide" data-ride="carousel">
              <ol className="carousel-indicators">
                <li data-target="#slider-carousel" data-slide-to="0" className="active"></li>
                <li data-target="#slider-carousel" data-slide-to="1"></li>
                <li data-target="#slider-carousel" data-slide-to="2"></li>
              </ol>

              <div className="carousel-inner">
                <div className="item active">
                  <div className="col-sm-6">
                    <h1>
                      <span>E</span>-SHOPPER
                    </h1>
                    <h2>Modern Fashion & Apparel</h2>
                    <p>
                      Explore the latest trends in mens, womens, sportswear, and kids apparel with guaranteed premium quality and unbeatable prices.
                    </p>
                    <Link to="/shop" className="btn btn-default get">
                      Shop Now
                    </Link>
                  </div>
                  <div className="col-sm-6">
                    <img src="/user/images/home/girl1.jpg" className="girl img-responsive" alt="Girl 1" />
                    <img src="/user/images/home/pricing.png" className="pricing" alt="Pricing" />
                  </div>
                </div>

                <div className="item">
                  <div className="col-sm-6">
                    <h1>
                      <span>E</span>-SHOPPER
                    </h1>
                    <h2>100% Responsive Design</h2>
                    <p>
                      Seamless shopping across desktop, tablet, and mobile. Enjoy lightning fast checkout and real-time inventory updates.
                    </p>
                    <Link to="/shop" className="btn btn-default get">
                      Explore Deals
                    </Link>
                  </div>
                  <div className="col-sm-6">
                    <img src="/user/images/home/girl2.jpg" className="girl img-responsive" alt="Girl 2" />
                    <img src="/user/images/home/pricing.png" className="pricing" alt="Pricing" />
                  </div>
                </div>

                <div className="item">
                  <div className="col-sm-6">
                    <h1>
                      <span>E</span>-SHOPPER
                    </h1>
                    <h2>New Season Arrivals</h2>
                    <p>
                      Elevate your wardrobe with top trending designs. Free shipping on all orders over $100!
                    </p>
                    <Link to="/shop" className="btn btn-default get">
                      Discover Collection
                    </Link>
                  </div>
                  <div className="col-sm-6">
                    <img src="/user/images/home/girl3.jpg" className="girl img-responsive" alt="Girl 3" />
                    <img src="/user/images/home/pricing.png" className="pricing" alt="Pricing" />
                  </div>
                </div>
              </div>

              <a href="#slider-carousel" className="left control-carousel hidden-xs" data-slide="prev">
                <i className="fa fa-angle-left"></i>
              </a>
              <a href="#slider-carousel" className="right control-carousel hidden-xs" data-slide="next">
                <i className="fa fa-angle-right"></i>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Slider;
