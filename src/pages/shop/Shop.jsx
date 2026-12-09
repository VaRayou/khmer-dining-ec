import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { UtensilsCrossed } from 'lucide-react';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import ProductCard from '../../components/shop/ProductCard';
import ProductFilter, { matchesFilter } from '../../components/shop/ProductFilter';
import KbachTitle from '../../components/restaurant/KbachTitle';
import { useLanguage } from '../../context/LanguageContext';
import { useReveal } from '../../hooks/useReveal';

const ITEMS_PER_PAGE = 8;

/** Customer menu page (route /shop, aliases /menu and /products). Dishes = products. */
function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState(() => productService.getCachedProducts());
  const [categories, setCategories] = useState(() => categoryService.getCachedCategories());
  const [loading, setLoading] = useState(() => productService.getCachedProducts().length === 0);
  const gridRef = useRef(null);
  const { t } = useLanguage();

  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [sortBy, setSortBy] = useState('default');
  const [activeFilters, setActiveFilters] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'All');
    setSearchTerm(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [prodData, catData] = await Promise.all([productService.getProducts(), categoryService.getCategories()]);
        if (!alive) return;
        setProducts(prodData);
        setCategories(catData);
      } catch (err) {
        console.warn('Failed to load menu', err);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const updateParam = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (!value || value === 'All') params.delete(key);
    else params.set(key, value);
    setSearchParams(params);
  };

  const handleSelectCategory = (name) => {
    setSelectedCategory(name);
    setCurrentPage(1);
    updateParam('category', name);
  };

  const handleSearchChange = (term) => {
    setSearchTerm(term);
    setCurrentPage(1);
    updateParam('search', term);
  };

  const handleToggleFilter = (key) => {
    setActiveFilters((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSelectedCategory('All');
    setSearchTerm('');
    setSortBy('default');
    setActiveFilters([]);
    setCurrentPage(1);
    setSearchParams({});
  };

  const filtered = useMemo(() => {
    let result = [...products];
    if (selectedCategory && selectedCategory !== 'All') {
      result = result.filter((p) => p.category && p.category.toLowerCase() === selectedCategory.toLowerCase());
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (p) =>
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.description && p.description.toLowerCase().includes(q)) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.ingredients || []).some((i) => i.toLowerCase().includes(q))
      );
    }
    activeFilters.forEach((key) => { result = result.filter((p) => matchesFilter(p, key)); });
    switch (sortBy) {
      case 'price-low': result.sort((a, b) => Number(a.price || 0) - Number(b.price || 0)); break;
      case 'price-high': result.sort((a, b) => Number(b.price || 0) - Number(a.price || 0)); break;
      case 'name-asc': result.sort((a, b) => (a.name || '').localeCompare(b.name || '')); break;
      case 'name-desc': result.sort((a, b) => (b.name || '').localeCompare(a.name || '')); break;
      default: break;
    }
    return result;
  }, [products, selectedCategory, searchTerm, sortBy, activeFilters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const pageItems = useMemo(
    () => filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE),
    [filtered, page]
  );

  useReveal(gridRef, []);

  return (
    <div ref={gridRef}>
      <header className="nh-page-hero">
        <div className="nh-container">
          <KbachTitle text="បញ្ជីមុខម្ហូប" />
          <span className="nh-label" style={{ display: 'block', marginTop: 12 }}>{t('shop.label')}</span>
          <h1 className="nh-h1">{t('shop.title')} <em>{t('shop.titleEm')}</em></h1>
          <p className="nh-lead">{t('shop.lead')}</p>
        </div>
      </header>

      <div className="nh-container" style={{ paddingBottom: 90 }}>
        <ProductFilter
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectCategory}
          searchTerm={searchTerm}
          onSearchChange={handleSearchChange}
          sortBy={sortBy}
          onSortChange={setSortBy}
          activeFilters={activeFilters}
          onToggleFilter={handleToggleFilter}
          onResetFilters={handleResetFilters}
          totalResults={filtered.length}
        />

        {loading ? (
          <div className="nh-grid nh-grid--4">{[0, 1, 2, 3].map((i) => <div className="nh-skel" key={i} />)}</div>
        ) : pageItems.length === 0 ? (
          <div className="nh-empty">
            <UtensilsCrossed size={36} color="#b69a70" />
            <h3>No dishes found</h3>
            <p className="nh-muted">Try a different search or clear the filters.</p>
            <button type="button" className="nh-btn" onClick={handleResetFilters} style={{ marginTop: 18 }}>Reset filters</button>
          </div>
        ) : (
          <div className="nh-grid nh-grid--4" data-reveal-stagger key={`${page}-${selectedCategory}-${activeFilters.join()}-${sortBy}-${searchTerm}`}>
            {pageItems.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="nh-pagination" aria-label="Menu pages">
            <button type="button" className="nh-page-btn" disabled={page === 1} onClick={() => setCurrentPage(page - 1)} aria-label="Previous page">&lsaquo;</button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                type="button"
                className={`nh-page-btn ${page === i + 1 ? 'is-on' : ''}`}
                onClick={() => setCurrentPage(i + 1)}
                aria-current={page === i + 1 ? 'page' : undefined}
              >
                {i + 1}
              </button>
            ))}
            <button type="button" className="nh-page-btn" disabled={page === totalPages} onClick={() => setCurrentPage(page + 1)} aria-label="Next page">&rsaquo;</button>
          </nav>
        )}
      </div>
    </div>
  );
}

export default Shop;
