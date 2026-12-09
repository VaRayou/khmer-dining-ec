import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Heart, ShoppingBag, Wine, Info, Check, ArrowLeft } from 'lucide-react';
import { productService } from '../../services/productService';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import ProductCard from '../../components/shop/ProductCard';
import KbachTitle from '../../components/restaurant/KbachTitle';
import DishReviews from '../../components/shop/DishReviews';
import { useLanguage } from '../../context/LanguageContext';
import { useReveal } from '../../hooks/useReveal';

/** Dish detail page (route /shop/:id, alias /menu/:id). */
function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { has, toggle } = useWishlist();
  const { isKhmer, t, translateDish, translateCategory } = useLanguage();
  const pageRef = useRef(null);

  const initialCached = useMemo(() => {
    const all = productService.getCachedProducts();
    const found = all.find((p) => String(p.id) === String(id)) || null;
    if (!found) return { found: null, rel: [] };
    const others = all.filter((p) => String(p.id) !== String(found.id));
    const sameCat = others.filter((p) => p.category === found.category);
    return {
      found,
      rel: [...sameCat, ...others.filter((p) => p.category !== found.category)].slice(0, 4),
    };
  }, [id]);

  const [product, setProduct] = useState(() => initialCached.found);
  const [related, setRelated] = useState(() => initialCached.rel);
  const [loading, setLoading] = useState(() => !initialCached.found);
  const [quantity, setQuantity] = useState(1);
  const [optionIdx, setOptionIdx] = useState(0);
  const [imageIdx, setImageIdx] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (initialCached.found) {
        setProduct(initialCached.found);
        setRelated(initialCached.rel);
        setLoading(false);
      } else {
        setLoading(true);
      }
      setQuantity(1);
      setOptionIdx(0);
      setImageIdx(0);
      window.scrollTo(0, 0);
      try {
        const [data, all] = await Promise.all([
          productService.getProductById(id),
          productService.getProducts(),
        ]);
        if (!alive) return;
        if (data) {
          setProduct(data);
          const others = all.filter((p) => String(p.id) !== String(data.id));
          const sameCat = others.filter((p) => p.category === data.category);
          setRelated([...sameCat, ...others.filter((p) => p.category !== data.category)].slice(0, 4));
        } else if (!initialCached.found) {
          setProduct(null);
        }
      } catch (err) {
        console.warn('Failed to load dish', err);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [id, initialCached]);

  useReveal(pageRef, [product?.id, related.length]);

  const options = useMemo(() => (product?.variants?.length ? product.variants : []), [product]);
  const option = options[optionIdx] || null;
  const unitPrice = option ? Number(option.price) || Number(product.price) : Number(product?.price) || 0;
  const maxQty = Math.max(0, Math.min(Number(product?.stock) || 0, option ? Number(option.stock) || Number(product.stock) : Infinity));
  const soldOut = !product || product.availability === 'Sold Out' || maxQty <= 0;
  const gallery = product ? (product.gallery?.length ? product.gallery : [product.image]) : [];
  const total = Number((unitPrice * quantity).toFixed(2));

  const clampQty = (value) => Math.min(Math.max(1, Number(value) || 1), Math.max(1, maxQty));

  const buildCartItem = () => ({
    ...product,
    id: optionIdx === 0 ? product.id : `${product.id}::${option?.name}`,
    dishId: product.id,
    price: unitPrice,
    selectedOption: option?.name || '',
    stock: maxQty || product.stock,
  });

  const handleAdd = () => addToCart(buildCartItem(), quantity);
  const handleOrderNow = () => { handleAdd(); navigate('/cart'); };

  if (loading) {
    return <div className="nh-container" style={{ padding: '120px 0' }}><div className="nh-skel" style={{ aspectRatio: '16/8' }} /></div>;
  }

  if (!product) {
    return (
      <div className="nh-container nh-empty-cart">
        <Info size={40} color="#b69a70" />
        <h2>Dish not found</h2>
        <p className="nh-muted">This dish is no longer on the menu.</p>
        <Link to="/shop" className="nh-btn nh-btn--gold" style={{ marginTop: 20 }}>Back to the menu</Link>
      </div>
    );
  }

  const wished = has(product.id);
  const dish = translateDish(product);

  return (
    <div ref={pageRef}>
      <div className="nh-container">
        <div className="nh-detail-topbar">
          <Link to="/shop" className="nh-back-link">
            <ArrowLeft size={16} />
            <span>{isKhmer ? 'ត្រឡប់ទៅម៉ឺនុយ' : 'Back to Menu'}</span>
          </Link>
          <nav className="nh-crumbs" aria-label="Breadcrumb" style={{ padding: 0 }}>
            <Link to="/">{isKhmer ? 'ទំព័រដើម' : 'Home'}</Link> /{' '}
            <Link to="/shop">{isKhmer ? 'ម៉ឺនុយ' : 'Menu'}</Link> /{' '}
            <Link to={`/shop?category=${encodeURIComponent(product.category)}`}>{translateCategory(product.category)}</Link> /{' '}
            <b>{dish.name}</b>
          </nav>
        </div>

        <div className="nh-detail">
          <div className="nh-detail__gallery">
            <div className="nh-detail__stage">
              <AnimatePresence mode="wait">
                <motion.img
                  key={gallery[imageIdx]}
                  src={gallery[imageIdx]}
                  alt={product.name}
                  initial={{ opacity: 0, scale: 0.94, rotate: -4 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 1.04 }}
                  transition={{ duration: 0.5, ease: [0.22, 0.8, 0.24, 1] }}
                />
              </AnimatePresence>
            </div>
            {gallery.length > 1 && (
              <div className="nh-detail__thumbs">
                {gallery.map((g, i) => (
                  <button key={g + i} type="button" className={`nh-thumb ${i === imageIdx ? 'is-on' : ''}`} onClick={() => setImageIdx(i)} aria-label={`Photo ${i + 1}`}>
                    <img src={g} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="nh-detail__info">
            {product.nameKh && <KbachTitle text={product.nameKh} />}
            <span className="nh-label" data-reveal>
              {translateCategory(product.category)}
              {product.chefSpecial ? ` · ${t('card.chefSpecial')}` : ''}
            </span>
            {(!isKhmer || !product.nameKh) && (
              <h1 className="nh-h1" data-reveal>{dish.name}</h1>
            )}
            {product.tagline && <p className="nh-italic nh-muted" style={{ fontFamily: 'var(--nh-serif)', fontSize: 22, margin: 0 }}>{product.tagline}</p>}

            <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
              <motion.span key={unitPrice} className="nh-price" style={{ fontSize: 42 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                ${unitPrice.toFixed(2)}
              </motion.span>
              <span className={`nh-card__avail ${soldOut ? 'is-out' : product.availability === 'Limited' ? 'is-limited' : ''}`}>
                {soldOut
                  ? t('card.soldOut')
                  : product.availability === 'Limited'
                    ? `${t('card.onlyLeft')} ${product.stock} ${t('card.left')}`
                    : isKhmer ? 'មានបម្រើថ្ងៃនេះ' : 'Available today'}
              </span>
            </div>

            <p className="nh-lead" data-reveal>{dish.description}</p>

            {options.length > 0 && (
              <div className="nh-block">
                <h4>Available options</h4>
                <div className="nh-options" role="radiogroup" aria-label="Portion options">
                  {options.map((o, i) => (
                    <button
                      key={o.name}
                      type="button"
                      role="radio"
                      aria-checked={i === optionIdx}
                      className={`nh-option ${i === optionIdx ? 'is-on' : ''}`}
                      onClick={() => { setOptionIdx(i); setQuantity(1); }}
                    >
                      <div><b>{o.name}</b><small>{Number(o.stock) > 0 ? `${o.stock} available` : 'Sold out'}</small></div>
                      <span>${Number(o.price).toFixed(2)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="nh-block">
              <div className="nh-buy">
                <div className="nh-qty" role="group" aria-label="Quantity">
                  <button type="button" onClick={() => setQuantity((q) => clampQty(q - 1))} disabled={quantity <= 1} aria-label="Decrease quantity"><Minus size={16} /></button>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, maxQty)}
                    value={quantity}
                    onChange={(e) => setQuantity(clampQty(e.target.value))}
                    aria-label="Quantity"
                  />
                  <button type="button" onClick={() => setQuantity((q) => clampQty(q + 1))} disabled={quantity >= maxQty} aria-label="Increase quantity"><Plus size={16} /></button>
                </div>
                <button type="button" className="nh-btn nh-btn--gold" disabled={soldOut} onClick={handleAdd}>
                  <ShoppingBag size={14} /> Add to cart · ${total.toFixed(2)}
                </button>
                <button
                  type="button"
                  className="nh-btn"
                  style={{ flex: '0 0 52px', padding: 0 }}
                  onClick={() => toggle(product.id)}
                  aria-pressed={wished}
                  aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
                >
                  <Heart size={16} fill={wished ? 'currentColor' : 'none'} />
                </button>
              </div>
              <button type="button" className="nh-link-arrow" style={{ marginTop: 18 }} disabled={soldOut} onClick={handleOrderNow}>Order now</button>
            </div>

            {product.ingredients.length > 0 && (
              <div className="nh-block">
                <h4>Ingredients</h4>
                <div className="nh-tags">{product.ingredients.map((i) => <span className="nh-tag" key={i}>{i}</span>)}</div>
              </div>
            )}

            <div className="nh-block">
              <h4>Dietary information</h4>
              {product.dietary.length > 0 || product.spicy ? (
                <div className="nh-tags" style={{ marginBottom: 12 }}>
                  {product.dietary.map((d) => <span className="nh-tag nh-tag--gold" key={d}><Check size={11} style={{ display: 'inline', marginRight: 4 }} />{d}</span>)}
                  {product.spicy && <span className="nh-tag nh-tag--gold">Spicy</span>}
                </div>
              ) : (
                <p className="nh-muted" style={{ margin: '0 0 10px' }}>No dietary labels listed for this dish.</p>
              )}
              <p className="nh-note"><Info size={14} /> {product.dietaryVerified ? 'Verified by our kitchen.' : 'Demo labels - not yet verified. Please tell us about allergies when ordering.'}</p>
            </div>

            {product.winePairing && (
              <div className="nh-block">
                <h4>Suggested pairing</h4>
                <p className="nh-pairing" style={{ margin: 0 }}><Wine size={16} /><span>{product.winePairing}</span></p>
              </div>
            )}
          </div>
        </div>

        <DishReviews productId={product.id} />
      </div>

      {related.length > 0 && (
        <section className="nh-related">
          <div className="nh-container">
            <div className="nh-section-head" data-reveal>
              <div>
                <span className="nh-label">{isKhmer ? 'អ្នកក៏អាចចូលចិត្ត' : 'You may also like'}</span>
                <h2 className="nh-h2">{isKhmer ? <>មុខម្ហូប <em>ប្រហាក់ប្រហែល</em></> : <>Related <em>dishes</em></>}</h2>
              </div>
            </div>
            <div className="nh-grid nh-grid--4" data-reveal-stagger>
              {related.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom "Add to Order" Thumb Bar */}
      <div className="nh-detail-thumbbar">
        <div className="nh-detail-thumbbar__price">
          <span>{option ? option.name : translateCategory(product.category)}</span>
          <strong>${total.toFixed(2)}</strong>
        </div>
        <div className="nh-detail-thumbbar__qty" role="group" aria-label="Quantity">
          <button
            type="button"
            onClick={() => setQuantity((q) => clampQty(q - 1))}
            disabled={quantity <= 1 || soldOut}
            aria-label="Decrease quantity"
          >
            <Minus size={14} />
          </button>
          <span>{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => clampQty(q + 1))}
            disabled={quantity >= maxQty || soldOut}
            aria-label="Increase quantity"
          >
            <Plus size={14} />
          </button>
        </div>
        <button
          type="button"
          className="nh-btn nh-btn--gold nh-detail-thumbbar__cta"
          disabled={soldOut}
          onClick={handleAdd}
        >
          <ShoppingBag size={14} />
          <span>{soldOut ? t('card.soldOut') : (isKhmer ? 'ដាក់កន្ត្រក' : 'Add to order')}</span>
        </button>
      </div>
    </div>
  );
}

export default ProductDetails;
