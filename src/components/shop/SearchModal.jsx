import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { productService } from '../../services/productService';

function SearchModal({ isOpen, onClose }) {
  const [term, setTerm] = useState('');
  const [dishes, setDishes] = useState([]);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    productService.getProducts().then((data) => { if (!cancelled) setDishes(data); }).catch(() => {});
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { cancelled = true; clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [isOpen, onClose]);

  useEffect(() => { if (!isOpen) setTerm(''); }, [isOpen]);

  const results = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return dishes.slice(0, 5);
    return dishes.filter((d) =>
      [d.name, d.category, d.description, ...(d.ingredients || [])].some((v) => String(v || '').toLowerCase().includes(q))
    ).slice(0, 8);
  }, [term, dishes]);

  if (!isOpen) return null;

  const submit = (e) => {
    e.preventDefault();
    if (!term.trim()) return;
    onClose();
    navigate(`/shop?search=${encodeURIComponent(term.trim())}`);
  };

  return (
    <div className="nh-search" role="dialog" aria-modal="true" aria-label="Search the menu" onClick={onClose}>
      <div className="nh-search__box" onClick={(e) => e.stopPropagation()}>
        <form className="nh-search__field" onSubmit={submit}>
          <Search size={24} color="#b69a70" />
          <input ref={inputRef} value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search dishes, ingredients…" aria-label="Search" />
          <button type="button" className="nh-icon-btn" onClick={onClose} aria-label="Close search"><X size={22} /></button>
        </form>
        <div className="nh-search__results">
          {results.length === 0 && <p className="nh-muted" style={{ padding: 12 }}>No dishes match &ldquo;{term}&rdquo;.</p>}
          {results.map((d) => (
            <button key={d.id} type="button" className="nh-search__item" onClick={() => { onClose(); navigate(`/shop/${d.id}`); }}>
              <img src={d.image} alt="" />
              <div>
                <strong>{d.name}</strong>
                <span>{d.category} · ${Number(d.price).toFixed(2)}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SearchModal;
