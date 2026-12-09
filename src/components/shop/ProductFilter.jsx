import React from 'react';
import { Search } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

// eslint-disable-next-line react-refresh/only-export-components
export const DIETARY_FILTERS = [
  { key: 'chef', label: "Chef's Special" },
  { key: 'seafood', label: 'Seafood' },
  { key: 'spicy', label: 'Spicy' },
  { key: 'vegetarian', label: 'Vegetarian' },
  { key: 'vegan', label: 'Vegan' },
  { key: 'gluten-free', label: 'Gluten-Free' },
];

/** Does a dish satisfy a given filter key? (Dietary data is demo data until verified.) */
// eslint-disable-next-line react-refresh/only-export-components
export const matchesFilter = (dish, key) => {
  const diet = (dish.dietary || []).map((d) => d.toLowerCase());
  switch (key) {
    case 'vegetarian': return diet.includes('vegetarian') || diet.includes('vegan');
    case 'vegan': return diet.includes('vegan');
    case 'seafood': return diet.includes('seafood') || String(dish.category).toLowerCase() === 'seafood';
    case 'spicy': return Boolean(dish.spicy);
    case 'chef': return Boolean(dish.chefSpecial);
    case 'gluten-free': return diet.includes('gluten-free') || diet.includes('gf');
    default: return true;
  }
};

function ProductFilter({
  categories,
  selectedCategory,
  onSelectCategory,
  searchTerm,
  onSearchChange,
  sortBy,
  onSortChange,
  activeFilters,
  onToggleFilter,
  onResetFilters,
  totalResults,
}) {
  const { isKhmer, translateCategory, translateTag } = useLanguage();
  const hasFilters = selectedCategory !== 'All' || searchTerm || activeFilters.length > 0 || sortBy !== 'default';

  return (
    <div className="nh-toolbar">
      <div className="nh-toolbar__row">
        <label className="nh-field nh-field--grow">
          <Search size={16} />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={isKhmer ? 'ស្វែងរកមុខម្ហូប ឬគ្រឿងផ្សំ…' : 'Search dishes, ingredients…'}
            aria-label="Search the menu"
          />
        </label>
        <label className="nh-field" style={{ minWidth: 220 }}>
          <select value={sortBy} onChange={(e) => onSortChange(e.target.value)} aria-label="Sort dishes">
            <option value="default">{isKhmer ? 'តម្រៀប៖ តាមលំដាប់បញ្ជី' : 'Sort: Menu order'}</option>
            <option value="price-low">{isKhmer ? 'តម្លៃ៖ ទាបទៅខ្ពស់' : 'Price: Low to High'}</option>
            <option value="price-high">{isKhmer ? 'តម្លៃ៖ ខ្ពស់ទៅទាប' : 'Price: High to Low'}</option>
            <option value="name-asc">{isKhmer ? 'ឈ្មោះ៖ ក ទៅ អ' : 'Name: A to Z'}</option>
            <option value="name-desc">{isKhmer ? 'ឈ្មោះ៖ អ ទៅ ក' : 'Name: Z to A'}</option>
          </select>
        </label>
      </div>

      <div className="nh-sticky-cats">
        <div className="nh-chips" role="group" aria-label="Food categories">
          <button type="button" className={`nh-chip ${selectedCategory === 'All' ? 'is-on' : ''}`} onClick={() => onSelectCategory('All')}>
            {isKhmer ? 'មុខម្ហូបទាំងអស់' : 'All dishes'}
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`nh-chip ${selectedCategory.toLowerCase() === c.name.toLowerCase() ? 'is-on' : ''}`}
              onClick={() => onSelectCategory(c.name)}
            >
              {translateCategory(c.name)}
            </button>
          ))}
        </div>
      </div>

      <div className="nh-chips" role="group" aria-label="Dietary and special filters">
        {DIETARY_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={activeFilters.includes(f.key)}
            className={`nh-chip nh-chip--diet ${activeFilters.includes(f.key) ? 'is-on' : ''}`}
            onClick={() => onToggleFilter(f.key)}
          >
            {f.key === 'chef' ? (isKhmer ? 'ពិសេសមេចុងភៅ' : f.label) : translateTag(f.label)}
          </button>
        ))}
      </div>

      <div className="nh-toolbar__row" style={{ justifyContent: 'space-between' }}>
        <span className="nh-result-count" aria-live="polite">{totalResults} {totalResults === 1 ? 'dish' : 'dishes'}</span>
        <span className="nh-note">Dietary labels are demo data and must be verified with the kitchen before ordering.</span>
        {hasFilters && <button type="button" className="nh-link-arrow" onClick={onResetFilters}>Reset filters</button>}
      </div>
    </div>
  );
}

export default ProductFilter;
