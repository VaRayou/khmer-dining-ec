import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus, Minus, Check, ArrowUpRight, Clock, Flame } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useLanguage } from '../../context/LanguageContext';

/** Luxury fine-dining dish card (kept as ProductCard.jsx so existing imports keep working). */
function ProductCard({ product }) {
  const { cart, addToCart, updateQuantity } = useCart();
  const { has, toggle } = useWishlist();
  const { t, isKhmer, translateDish, translateCategory, translateTag } = useLanguage();
  const [justAdded, setJustAdded] = useState(false);

  const dish = translateDish(product);
  const soldOut = product.availability === 'Sold Out' || product.stock <= 0;
  const limited = product.availability === 'Limited';
  const wished = has(product.id);
  const altImage = Array.isArray(product.gallery) && product.gallery.length > 1 ? product.gallery[1] : null;
  const tags = [...(product.dietary || []).slice(0, 2), ...(product.spicy ? ['Spicy'] : [])].slice(0, 2);
  const cartEntry = cart.find((item) => String(item.product.id) === String(product.id));
  const cartQty = cartEntry ? cartEntry.quantity : 0;
  const prepLabel =
    product.specs?.prepTime ||
    (String(product.category || '').toLowerCase().includes('drink')
      ? '5 min'
      : String(product.category || '').toLowerCase().includes('dessert')
        ? '10 min'
        : '15–20 min');

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (soldOut) return;
    addToCart(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className={`nh-card ${soldOut ? 'is-soldout' : ''}`}>
      <Link to={`/shop/${product.id}`} className="nh-card__media" aria-label={`View ${dish.name}`}>
        <img src={product.image} alt={dish.name} loading="lazy" decoding="async" />
        {altImage && <img className="nh-card__alt" src={altImage} alt="" loading="lazy" decoding="async" />}
        <div className="nh-card__vignette" aria-hidden="true" />

        <div className="nh-card__flags">
          {product.course && (
            <span className="nh-flag nh-flag--course">
              {isKhmer ? `មុខទី ${product.course}` : `Course 0${product.course}`}
            </span>
          )}
          {product.chefSpecial && <span className="nh-flag">{t('card.chefSpecial')}</span>}
          {soldOut && <span className="nh-flag nh-flag--out">{t('card.soldOut')}</span>}
        </div>

        <span className="nh-card__view-pill" aria-hidden="true">
          {t('card.details')} <ArrowUpRight size={12} />
        </span>
      </Link>

      <button
        type="button"
        className={`nh-card__heart ${wished ? 'is-on' : ''}`}
        onClick={() => toggle(product.id)}
        aria-pressed={wished}
        aria-label={wished ? `Remove ${dish.name} from wishlist` : `Add ${dish.name} to wishlist`}
      >
        <Heart size={15} fill={wished ? 'currentColor' : 'none'} />
      </button>

      <div className="nh-card__body">
        <div className="nh-card__top-meta">
          <span className="nh-card__cat">{translateCategory(product.category)}</span>
          {!isKhmer && product.nameKh && (
            <span className="nh-card__kh" lang="km">{product.nameKh}</span>
          )}
        </div>

        <h3 className="nh-card__title">
          <Link to={`/shop/${product.id}`}>{dish.name}</Link>
        </h3>

        <p className="nh-card__desc">{dish.shortDescription || dish.description}</p>

        <div className="nh-card__meta">
          <span className="nh-mini nh-mini--prep">
            <Clock size={10} /> {prepLabel}
          </span>
          {product.spicy && (
            <span className="nh-mini nh-mini--spicy">
              <Flame size={10} /> {translateTag('Spicy')}
            </span>
          )}
          {tags
            .filter((tag) => tag.toLowerCase() !== 'spicy')
            .slice(0, 1)
            .map((tag) => (
              <span className="nh-mini" key={tag}>{translateTag(tag)}</span>
            ))}
        </div>

        <div className="nh-card__foot">
          <div className="nh-card__price-col">
            <span className="nh-price">${Number(product.price).toFixed(2)}</span>
            <span className={`nh-card__avail ${soldOut ? 'is-out' : limited ? 'is-limited' : ''}`}>
              {soldOut
                ? t('card.soldOut')
                : limited
                  ? `${t('card.onlyLeft')} ${product.stock} ${t('card.left')}`
                  : t('card.available')}
            </span>
          </div>

          {cartQty > 0 && !soldOut ? (
            <div className="nh-card__stepper" role="group" aria-label={`Quantity for ${dish.name}`}>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  updateQuantity(product.id, cartQty - 1);
                }}
                aria-label={`Decrease ${dish.name} quantity`}
              >
                <Minus size={13} />
              </button>
              <span>{cartQty}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  updateQuantity(product.id, cartQty + 1);
                }}
                disabled={cartQty >= (product.stock || 99)}
                aria-label={`Increase ${dish.name} quantity`}
              >
                <Plus size={13} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={`nh-card__add ${justAdded ? 'is-added' : ''}`}
              disabled={soldOut}
              onClick={handleQuickAdd}
              aria-label={`Add ${dish.name} to order`}
            >
              {justAdded ? (
                <>
                  <Check size={14} /> {isKhmer ? 'បានដាក់' : 'Added'}
                </>
              ) : (
                <>
                  <Plus size={14} /> {t('card.addToCart')}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
