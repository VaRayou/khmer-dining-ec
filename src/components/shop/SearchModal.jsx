import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Plus, Check, Sparkles } from 'lucide-react';
import { productService } from '../../services/productService';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';

const POPULAR_SEARCH_TAGS = ['Amok', 'Kampot', 'Noodles', 'Seafood', 'Gluten-Free', 'Cocktail'];

function SearchModal({ isOpen, onClose }) {
  const [term, setTerm] = useState('');
  const [dishes, setDishes] = useState(() => productService.getCachedProducts());
  const [addedId, setAddedId] = useState(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isKhmer, translateDish, translateCategory } = useLanguage();

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    setDishes(productService.getCachedProducts());
    productService.getProducts().then((data) => { if (!cancelled) setDishes(data); }).catch(() => {});
    const timer = setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { cancelled = true; clearTimeout(timer); window.removeEventListener('keydown', onKey); };
  }, [isOpen, onClose]);

  useEffect(() => { if (!isOpen) setTerm(''); }, [isOpen]);

  const results = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return dishes.slice(0, 6);
    return dishes.filter((d) =>
      [d.name, d.nameKh, d.category, d.description, ...(d.dietary || []), ...(d.ingredients || [])].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    ).slice(0, 8);
  }, [term, dishes]);

  if (!isOpen) return null;

  const submit = (e) => {
    e.preventDefault();
    if (!term.trim()) return;
    onClose();
    navigate(`/shop?search=${encodeURIComponent(term.trim())}`);
  };

  const handleQuickAdd = (e, dishObj) => {
    e.stopPropagation();
    if (dishObj.availability === 'Sold Out' || dishObj.stock <= 0) return;
    addToCart(dishObj, 1);
    setAddedId(dishObj.id);
    setTimeout(() => setAddedId((prev) => (prev === dishObj.id ? null : prev)), 1000);
  };

  return (
    <div className="nh-search" role="dialog" aria-modal="true" aria-label="Search the menu" onClick={onClose}>
      <div className="nh-search__box" onClick={(e) => e.stopPropagation()}>
        <form className="nh-search__field" onSubmit={submit}>
          <Search size={22} color="#b69a70" />
          <input
            ref={inputRef}
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={isKhmer ? 'ស្វែងរកមុខម្ហូប ឬគ្រឿងផ្សំ…' : 'Search dishes, Khmer names, ingredients…'}
            aria-label="Search"
          />
          {term && (
            <button
              type="button"
              className="nh-icon-btn"
              onClick={() => { setTerm(''); inputRef.current?.focus(); }}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
          <button type="button" className="nh-icon-btn" onClick={onClose} aria-label="Close search"><X size={22} /></button>
        </form>

        <div className="nh-search__tags" aria-label="Popular searches">
          <span className="nh-search__tags-label">
            <Sparkles size={11} /> {isKhmer ? 'ពេញនិយម៖' : 'Popular:'}
          </span>
          {POPULAR_SEARCH_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`nh-drawer-pref-chip ${term.toLowerCase() === tag.toLowerCase() ? 'is-on' : ''}`}
              onClick={() => setTerm(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="nh-search__results">
          {results.length === 0 && (
            <p className="nh-muted" style={{ padding: 16 }}>
              {isKhmer ? `រកមិនឃើញមុខម្ហូបសម្រាប់ “${term}” ទេ។` : `No dishes match “${term}”.`}
            </p>
          )}
          {results.map((d) => {
            const dish = translateDish(d);
            const soldOut = d.availability === 'Sold Out' || d.stock <= 0;
            const isJustAdded = addedId === d.id;
            return (
              <div
                key={d.id}
                role="button"
                tabIndex={0}
                className="nh-search__item"
                onClick={() => { onClose(); navigate(`/shop/${d.id}`); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onClose();
                    navigate(`/shop/${d.id}`);
                  }
                }}
              >
                <img src={d.image} alt={dish.name} loading="lazy" decoding="async" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                    <strong>{dish.name}</strong>
                    {!isKhmer && d.nameKh && (
                      <small style={{ color: 'rgba(212,181,124,0.8)', fontSize: 12 }} lang="km">{d.nameKh}</small>
                    )}
                  </div>
                  <span>{translateCategory(d.category)} · ${Number(d.price).toFixed(2)}</span>
                </div>
                <button
                  type="button"
                  className={`nh-search__quick-add ${isJustAdded ? 'is-added' : ''}`}
                  disabled={soldOut}
                  onClick={(e) => handleQuickAdd(e, d)}
                  aria-label={`Add ${dish.name} to cart`}
                >
                  {isJustAdded ? <Check size={14} /> : <Plus size={14} />}
                  <span>{soldOut ? (isKhmer ? 'អស់' : 'Out') : isJustAdded ? (isKhmer ? 'បានដាក់' : 'Added') : (isKhmer ? 'ដាក់' : 'Add')}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default SearchModal;
