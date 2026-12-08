import React, { useState, useEffect, useMemo } from 'react';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import DataTable from '../../components/admin/DataTable';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';

const DEFAULT_DISH_IMAGE = '/img/menu/dish-01.svg';

/**
 * Menu Management (ManageMenu) - kept as ManageProducts.jsx to preserve
 * existing route and service compatibility.
 */
function ManageProducts() {
  const [dishes, setDishes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [viewMode, setViewMode] = useState('gallery'); // 'gallery' | 'table'
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState(null);
  const [dishToDelete, setDishToDelete] = useState(null);

  const initialForm = {
    name: '',
    category: 'Main Courses',
    price: '',
    stock: '15',
    availability: 'Available',
    image: DEFAULT_DISH_IMAGE,
    ingredients: '',
    description: '',
    tagline: '',
    winePairing: '',
    featured: false,
    chefSpecial: false,
  };
  const [formData, setFormData] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    try {
      const [pData, cData] = await Promise.all([
        productService.getProducts(),
        categoryService.getCategories(),
      ]);
      setDishes(pData || []);
      setCategories(cData || []);
    } catch (err) {
      console.error('Failed to load menu data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleOpenAddModal = () => {
    setEditingDish(null);
    setFormData({
      ...initialForm,
      category: categories[0]?.name || 'Main Courses',
    });
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (dish) => {
    setEditingDish(dish);
    setFormData({
      name: dish.name || '',
      category: dish.category || 'Main Courses',
      price: dish.price ?? '',
      stock: dish.stock ?? 10,
      availability: dish.availability || (dish.stock > 0 ? 'Available' : 'Sold Out'),
      image: dish.image || DEFAULT_DISH_IMAGE,
      ingredients: Array.isArray(dish.ingredients) ? dish.ingredients.join(', ') : (dish.ingredients || ''),
      description: dish.description || '',
      tagline: dish.tagline || dish.shortDescription || '',
      winePairing: dish.winePairing || '',
      featured: Boolean(dish.featured ?? dish.isFeatured),
      chefSpecial: Boolean(dish.chefSpecial),
    });
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenDeleteModal = (dish) => {
    setDishToDelete(dish);
    setIsDeleteModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, image: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const validateForm = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Dish name is required.';
    if (!formData.price || Number(formData.price) <= 0) errs.price = 'Valid price is required.';
    if (formData.stock === '' || Number(formData.stock) < 0) errs.stock = 'Portions cannot be negative.';
    if (!formData.category) errs.category = 'Category is required.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const stockNum = formData.availability === 'Sold Out' ? 0 : Number(formData.stock);
      const payload = {
        name: formData.name.trim(),
        category: formData.category,
        price: Number(formData.price),
        originalPrice: Number(formData.price),
        stock: stockNum,
        availability: formData.availability,
        image: formData.image.trim() || DEFAULT_DISH_IMAGE,
        gallery: [formData.image.trim() || DEFAULT_DISH_IMAGE],
        ingredients: formData.ingredients
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        description: formData.description.trim(),
        shortDescription: formData.tagline.trim() || formData.description.trim(),
        tagline: formData.tagline.trim(),
        winePairing: formData.winePairing.trim(),
        featured: Boolean(formData.featured),
        isFeatured: Boolean(formData.featured),
        chefSpecial: Boolean(formData.chefSpecial),
      };

      if (editingDish) {
        await productService.updateProduct(editingDish.id, payload);
        showFeedback(`Dish "${payload.name}" updated.`);
      } else {
        await productService.createProduct(payload);
        showFeedback(`Dish "${payload.name}" added to the menu.`);
      }
      setIsFormModalOpen(false);
      await loadData();
    } catch (err) {
      console.error(err);
      showFeedback('Could not save dish.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!dishToDelete) return;
    setSubmitting(true);
    try {
      await productService.deleteProduct(dishToDelete.id);
      showFeedback(`Removed "${dishToDelete.name}" from the menu.`);
      setIsDeleteModalOpen(false);
      setDishToDelete(null);
      await loadData();
    } catch (err) {
      console.error(err);
      showFeedback('Could not delete dish.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDishes = useMemo(() => {
    return dishes.filter((d) => {
      const matchesCat =
        selectedCategory === 'All' ||
        String(d.category).toLowerCase() === selectedCategory.toLowerCase();
      const q = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        String(d.name).toLowerCase().includes(q) ||
        String(d.description || '').toLowerCase().includes(q) ||
        (d.ingredients || []).some((i) => String(i).toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [dishes, selectedCategory, searchTerm]);

  const columns = [
    {
      key: 'image',
      label: 'Dish',
      render: (d) => (
        <div className="flex items-center gap-3">
          <img
            src={d.image || DEFAULT_DISH_IMAGE}
            alt={d.name}
            className="w-12 h-12 rounded-xl object-cover bg-slate-900 border border-slate-200 shrink-0"
            onError={(e) => { e.target.src = DEFAULT_DISH_IMAGE; }}
          />
          <div>
            <div className="font-bold text-slate-900 text-sm">{d.name}</div>
            <div className="text-xs text-slate-500 max-w-xs truncate">
              {(d.ingredients || []).slice(0, 4).join(', ') || d.shortDescription}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (d) => (
        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 text-xs font-semibold">
          {d.category}
        </span>
      ),
    },
    {
      key: 'price',
      label: 'Price',
      render: (d) => <strong className="font-mono text-slate-900">${Number(d.price || 0).toFixed(2)}</strong>,
    },
    {
      key: 'availability',
      label: 'Availability',
      render: (d) => {
        const soldOut = d.availability === 'Sold Out' || Number(d.stock) <= 0;
        const limited = !soldOut && (d.availability === 'Limited' || Number(d.stock) <= 5);
        return (
          <span
            className={`admin-status-badge ${
              soldOut ? 'badge-danger' : limited ? 'badge-warning' : 'badge-success'
            }`}
          >
            {soldOut ? 'Sold Out' : limited ? `Limited (${d.stock})` : `Available (${d.stock})`}
          </span>
        );
      },
    },
    {
      key: 'flags',
      label: 'Highlights',
      render: (d) => (
        <div className="flex flex-wrap gap-1">
          {d.featured && <span className="px-2 py-0.5 rounded bg-slate-900 text-[#B69A70] text-[10px] font-bold uppercase">Featured</span>}
          {d.chefSpecial && <span className="px-2 py-0.5 rounded bg-amber-600 text-white text-[10px] font-bold uppercase">Chef&apos;s Special</span>}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '150px',
      render: (d) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="nh-admin-action nh-admin-action--ghost"
            onClick={() => handleOpenEditModal(d)}
            title="Edit dish"
          >
            <i className="fa fa-edit" /> Edit
          </button>
          <button
            type="button"
            className="nh-admin-action bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white"
            onClick={() => handleOpenDeleteModal(d)}
            title="Delete dish"
          >
            <i className="fa fa-trash" />
          </button>
        </div>
      ),
    },
  ];

  if (loading) return <Loader text="Loading restaurant menu..." />;

  const availableCount = dishes.filter((d) => d.availability !== 'Sold Out' && Number(d.stock) > 0).length;
  const featuredCount = dishes.filter((d) => d.featured || d.chefSpecial).length;
  const avgPrice = dishes.length
    ? dishes.reduce((sum, d) => sum + (Number(d.price) || 0), 0) / dishes.length
    : 0;
  const lowStockCount = dishes.filter((d) => Number(d.stock) > 0 && Number(d.stock) <= 5).length;

  return (
    <div className="admin-page-content space-y-6">
      {/* Executive Culinary Catalog Banner */}
      <section className="nh-admin-banner !block !p-0 overflow-hidden">
        <div className="px-6 py-5 sm:px-7 sm:py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="nh-admin-banner__eyebrow">YEAK Culinary Catalog</span>
            <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#F5F1E9', fontStyle: 'normal' }}>
              Tasting Menu &amp; <em style={{ color: '#D4B57C' }}>Dishes</em>
            </h1>
            <p className="max-w-xl">
              Curate seasonal Khmer courses, update plating photography, manage daily portions, and highlight Chef&apos;s Specials.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="px-5 py-2.5 rounded-full bg-[#B69A70] hover:bg-[#D4B57C] text-[#141312] text-xs font-bold uppercase tracking-wider transition flex items-center gap-2 border-0 cursor-pointer shadow-sm"
            >
              <i className="fa fa-plus text-[10px]" /> Add New Dish
            </button>
          </div>
        </div>
        <div className="px-6 sm:px-7 py-3 bg-black/25 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Total Dishes</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">{dishes.length} <span className="text-[11px] font-normal text-stone-400">in {categories.length} courses</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">In Stock Today</span>
            <span className="text-sm font-bold text-emerald-300 tabular-nums">{availableCount} <span className="text-[11px] font-normal text-stone-400">ready to fire</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Chef&apos;s Highlights</span>
            <span className="text-sm font-bold text-[#D4B57C] tabular-nums">{featuredCount} <span className="text-[11px] font-normal text-stone-400">signature picks</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Avg. Menu Price</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">${avgPrice.toFixed(2)} {lowStockCount > 0 && <span className="text-[11px] font-medium text-amber-300 ml-1">· {lowStockCount} low</span>}</span>
          </div>
        </div>
      </section>

      {feedback && (
        <div className={`alert alert-${feedback.type}`}>
          <i className={`fa ${feedback.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}`} />{' '}
          {feedback.text}
        </div>
      )}

      {/* Filter & View Switcher Card */}
      <div className="bg-white rounded-2xl p-6 border border-[#E7E0D3] shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Interactive Category Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', ...categories.map((c) => c.name)].map((cat) => {
              const active = selectedCategory === cat;
              const count = cat === 'All' ? dishes.length : dishes.filter((d) => d.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => { setSelectedCategory(cat); setCurrentPage(1); }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                    active
                      ? 'bg-[#151513] text-[#F5F1E9] border-[#151513]'
                      : 'bg-[#FAF8F4] text-stone-600 border-[#E7E0D3] hover:border-[#B69A70] hover:text-[#151513]'
                  }`}
                >
                  {cat} <span className={`ml-1 ${active ? 'text-[#D4B57C]' : 'text-stone-400'}`}>{count}</span>
                </button>
              );
            })}
          </div>

          {/* Search + View Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="admin-search-box" style={{ width: 240 }}>
              <i className="fa fa-search text-stone-400 text-xs" />
              <input
                type="text"
                placeholder="Search dish or ingredient..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>
            <div className="inline-flex p-1 rounded-xl bg-[#F5F1E9] border border-[#E7E0D3]">
              <button
                type="button"
                onClick={() => setViewMode('gallery')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border-0 cursor-pointer transition-all ${
                  viewMode === 'gallery' ? 'bg-[#151513] text-[#F5F1E9] shadow-sm' : 'bg-transparent text-stone-600'
                }`}
              >
                <i className="fas fa-th-large mr-1.5" />Gallery
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border-0 cursor-pointer transition-all ${
                  viewMode === 'table' ? 'bg-[#151513] text-[#F5F1E9] shadow-sm' : 'bg-transparent text-stone-600'
                }`}
              >
                <i className="fas fa-list mr-1.5" />Table
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'gallery' ? (
          filteredDishes.length === 0 ? (
            <div className="py-14 text-center text-stone-500 text-sm">
              No dishes match your current filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredDishes.map((d) => {
                const soldOut = d.availability === 'Sold Out' || Number(d.stock) <= 0;
                const limited = !soldOut && (d.availability === 'Limited' || Number(d.stock) <= 5);
                const stockPct = Math.min(100, Math.round((Number(d.stock || 0) / 25) * 100));
                return (
                  <div
                    key={d.id}
                    className="group rounded-2xl bg-[#FAF8F4] border border-[#E7E0D3] hover:border-[#B69A70] overflow-hidden flex flex-col justify-between transition-all hover:shadow-md"
                  >
                    <div>
                      <div className="relative h-40 bg-[#141312] overflow-hidden">
                        <img
                          src={d.image || DEFAULT_DISH_IMAGE}
                          alt={d.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => { e.target.src = DEFAULT_DISH_IMAGE; }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-sm border border-white/15 text-[#F5F1E9] text-[10px] font-bold uppercase tracking-wider">
                          {d.category}
                        </span>
                        <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-[#141312]/90 border border-[#B69A70]/40 text-[#D4B57C] font-mono font-bold text-xs tabular-nums">
                          ${Number(d.price || 0).toFixed(2)}
                        </span>
                        {(d.featured || d.chefSpecial) && (
                          <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-[#B69A70] text-[#141312] text-[9.5px] font-extrabold uppercase tracking-wider">
                            {d.chefSpecial ? 'Chef Special' : 'Featured'}
                          </span>
                        )}
                      </div>

                      <div className="p-4">
                        <h3 className="font-bold text-[15px] text-[#151513] leading-snug mb-1 truncate" title={d.name}>
                          {d.name}
                        </h3>
                        <p className="text-xs text-stone-500 line-clamp-2 mb-3 min-h-[32px]">
                          {(d.ingredients || []).slice(0, 4).join(' · ') || d.shortDescription || 'Crafted fresh to order.'}
                        </p>

                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className={`font-bold ${soldOut ? 'text-rose-600' : limited ? 'text-amber-700' : 'text-emerald-700'}`}>
                            {soldOut ? 'Sold Out' : limited ? 'Low Portions' : 'Available'}
                          </span>
                          <span className="text-stone-500 font-semibold tabular-nums">{d.stock ?? 0} portions</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#EAE2D3] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${soldOut ? 'bg-rose-500' : limited ? 'bg-amber-500' : 'bg-[#B69A70]'}`}
                            style={{ width: `${Math.max(soldOut ? 0 : 12, stockPct)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3 bg-white border-t border-[#EFEAE0] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(d)}
                        className="nh-admin-action nh-admin-action--dark flex-1 justify-center"
                      >
                        <i className="fa fa-edit text-[11px]" /> Edit Dish
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenDeleteModal(d)}
                        className="nh-admin-action bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white px-3"
                        title="Delete dish"
                      >
                        <i className="fa fa-trash text-[11px]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <DataTable
            columns={columns}
            data={filteredDishes}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            emptyMessage="No dishes match your current filter."
          />
        )}
      </div>

      {/* Add / Edit Dish Modal */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={editingDish ? `Edit Dish: ${editingDish.name}` : 'Add New Dish'}
        size="lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="row">
            <div className="col-sm-7">
              <Input
                label="Dish Name *"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                error={formErrors.name}
                placeholder="e.g. Pan-Seared Cod, Brown Butter"
                required
              />
            </div>
            <div className="col-sm-5">
              <div className="form-group">
                <label className="control-label">Food Category *</label>
                <select
                  name="category"
                  className="form-control"
                  value={formData.category}
                  onChange={handleInputChange}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-sm-4">
              <Input
                label="Price (USD) *"
                name="price"
                type="number"
                step="0.01"
                value={formData.price}
                onChange={handleInputChange}
                error={formErrors.price}
                placeholder="38.00"
                required
              />
            </div>
            <div className="col-sm-4">
              <Input
                label="Portions Available *"
                name="stock"
                type="number"
                value={formData.stock}
                onChange={handleInputChange}
                error={formErrors.stock}
                required
              />
            </div>
            <div className="col-sm-4">
              <div className="form-group">
                <label className="control-label">Availability</label>
                <select
                  name="availability"
                  className="form-control"
                  value={formData.availability}
                  onChange={handleInputChange}
                >
                  <option value="Available">Available</option>
                  <option value="Limited">Limited</option>
                  <option value="Sold Out">Sold Out</option>
                </select>
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-sm-8">
              <Input
                label="Food Photograph URL"
                name="image"
                value={formData.image}
                onChange={handleInputChange}
                placeholder="/img/menu/dish-05.jpg"
              />
              <div className="form-group">
                <label className="control-label" style={{ fontSize: 12 }}>Or upload a food image</label>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="form-control" />
              </div>
            </div>
            <div className="col-sm-4 flex items-center justify-center">
              <img
                src={formData.image || DEFAULT_DISH_IMAGE}
                alt="Preview"
                className="w-24 h-24 rounded-full object-cover border border-slate-200 bg-slate-900"
                onError={(e) => { e.target.src = DEFAULT_DISH_IMAGE; }}
              />
            </div>
          </div>

          <Input
            label="Ingredients (comma-separated)"
            name="ingredients"
            value={formData.ingredients}
            onChange={handleInputChange}
            placeholder="Line-caught cod, Brown butter, Capers, Fennel, Parsley sauce"
          />

          <Input
            label="Wine Pairing (optional)"
            name="winePairing"
            value={formData.winePairing}
            onChange={handleInputChange}
            placeholder="Chablis Premier Cru, Burgundy 2020"
          />

          <div className="form-group">
            <label className="control-label">Description</label>
            <textarea
              name="description"
              rows={3}
              className="form-control"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Describe the flavours, technique, and presentation..."
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" name="featured" checked={formData.featured} onChange={handleInputChange} />
              Featured on Homepage
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" name="chefSpecial" checked={formData.chefSpecial} onChange={handleInputChange} />
              Chef&apos;s Special
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="default" type="button" onClick={() => setIsFormModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : editingDish ? 'Save Dish Changes' : 'Add Dish to Menu'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Remove Dish from Menu"
        size="sm"
      >
        <p className="text-sm text-slate-600 mb-5">
          Remove <strong>{dishToDelete?.name}</strong> from the menu? This action can be re-added later.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="default" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleConfirmDelete} disabled={submitting}>
            {submitting ? 'Removing...' : 'Remove Dish'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default ManageProducts;
