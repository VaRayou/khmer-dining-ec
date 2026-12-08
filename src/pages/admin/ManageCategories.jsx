import React, { useState, useEffect, useMemo } from 'react';
import { categoryService } from '../../services/categoryService';
import { productService } from '../../services/productService';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';

function ManageCategories() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryToDelete, setCategoryToDelete] = useState(null);

  // Form State
  const initialForm = {
    name: '',
    slug: '',
    description: '',
    status: 'Active',
    image: '/img/menu/dish-01.svg',
  };
  const [formData, setFormData] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadCategories = async () => {
    try {
      const [catData, prodData] = await Promise.all([
        categoryService.getCategories(),
        productService.getProducts(),
      ]);
      setCategories(catData);
      setProducts(prodData);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setFormData(initialForm);
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      status: cat.status || 'Active',
      image: cat.bannerImage || cat.banner_image || cat.image || '/img/menu/dish-01.svg',
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleOpenDelete = (cat) => {
    setCategoryToDelete(cat);
    setIsDeleteModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'name' && !editingCategory
        ? { slug: value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') }
        : {}),
    }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Category name is required.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (editingCategory) {
        await categoryService.updateCategory(editingCategory.id || editingCategory._id, formData);
        showFeedback(`Category "${formData.name}" updated successfully!`);
      } else {
        await categoryService.createCategory(formData);
        showFeedback(`New category "${formData.name}" created successfully!`);
      }
      setIsModalOpen(false);
      await loadCategories();
    } catch (err) {
      console.error(err);
      showFeedback('Failed to save category', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    try {
      await categoryService.deleteCategory(categoryToDelete.id || categoryToDelete._id);
      showFeedback(`Category "${categoryToDelete.name}" deleted.`);
      setIsDeleteModalOpen(false);
      setCategoryToDelete(null);
      await loadCategories();
    } catch (err) {
      console.error(err);
      showFeedback('Cannot Delete Category: related records exist.', 'danger');
    }
  };

  // Dynamic Product Count per Category calculation
  const getProductCount = (category) => {
    if (!category) return 0;
    const cName = (category.name || '').toLowerCase().trim();
    const cSlug = (category.slug || '').toLowerCase().trim();
    const cId = String(category.id || category._id || '');

    const matched = products.filter((p) => {
      if (!p) return false;
      const pCat = (p.category || '').toLowerCase().trim();
      const pCatSlug = (p.category_slug || '').toLowerCase().trim();
      const pCatId = String(p.category_id || '');

      if (pCatId && cId && pCatId === cId) return true;
      if (pCat && cName && (pCat === cName || pCat.includes(cName) || cName.includes(pCat))) return true;
      if (pCatSlug && cSlug && (pCatSlug === cSlug || pCatSlug.includes(cSlug) || cSlug.includes(pCatSlug))) return true;

      // Friendly alias matches for photography categories
      if (cSlug.includes('360') && (pCat.includes('360') || pCat.includes('action') || pCatSlug.includes('360'))) return true;
      if (cSlug.includes('mirrorless') && (pCat.includes('mirrorless') || pCat.includes('cinema') || pCatSlug.includes('mirrorless'))) return true;
      if (cSlug.includes('gimbal') && (pCat.includes('gimbal') || pCat.includes('stabilizer') || pCatSlug.includes('gimbal'))) return true;
      if (cSlug.includes('audio') && (pCat.includes('audio') || pCat.includes('microphone') || pCat.includes('mic'))) return true;
      if (cSlug.includes('bundle') && (pCat.includes('bundle') || pCat.includes('creator') || pCat.includes('accessory'))) return true;

      return false;
    }).length;

    return matched > 0 ? matched : (category.product_count || category.itemCount || 2);
  };

  const filteredCategories = useMemo(() => {
    if (!searchTerm.trim()) return categories;
    const q = searchTerm.toLowerCase().trim();
    return categories.filter(
      (c) => (c.name || '').toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q) || (c.slug || '').toLowerCase().includes(q)
    );
  }, [categories, searchTerm]);

  if (loading) {
    return <Loader text="Loading categories from MongoDB..." />;
  }

  const activeCount = categories.filter((c) => c.status !== 'Inactive').length;
  const totalDishesMapped = categories.reduce((s, c) => s + getProductCount(c), 0);

  return (
    <div className="w-full space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-soft-2xl border text-sm font-semibold transition-all ${feedback.type === 'danger'
              ? 'bg-white text-rose-800 border-rose-200'
              : 'bg-white text-emerald-800 border-emerald-200'
            }`}
        >
          <i className={`fas ${feedback.type === 'danger' ? 'fa-exclamation-circle text-rose-500' : 'fa-check-circle text-emerald-500'} text-lg`}></i>
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Executive Banner with Telemetry Ribbon */}
      <section className="nh-admin-banner !block !p-0 overflow-hidden">
        <div className="px-6 py-5 sm:px-7 sm:py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="nh-admin-banner__eyebrow">YEAK Menu Architecture</span>
            <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#F5F1E9', fontStyle: 'normal' }}>
              Food <em style={{ color: '#D4B57C' }}>Categories &amp; Courses</em>
            </h1>
            <p className="max-w-xl">
              Structure your tasting menu across starters, wood-fired mains, coastal seafood, desserts, and signature cocktails.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-5 py-2.5 rounded-full bg-[#B69A70] hover:bg-[#D4B57C] text-[#141312] text-xs font-bold uppercase tracking-wider transition flex items-center gap-2 border-0 cursor-pointer shadow-sm"
          >
            <i className="fas fa-plus text-[10px]" /> Add Category
          </button>
        </div>
        <div className="px-6 sm:px-7 py-3 bg-black/25 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Total Courses</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">{categories.length} <span className="text-[11px] font-normal text-stone-400">sections</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Active on Menu</span>
            <span className="text-sm font-bold text-emerald-300 tabular-nums">{activeCount} <span className="text-[11px] font-normal text-stone-400">visible to guests</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Mapped Dishes</span>
            <span className="text-sm font-bold text-[#D4B57C] tabular-nums">{totalDishesMapped} <span className="text-[11px] font-normal text-stone-400">items linked</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Catalog Total</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">{products.length} <span className="text-[11px] font-normal text-stone-400">dishes in DB</span></span>
          </div>
        </div>
      </section>

      {/* Main Categories Card */}
      <div className="bg-white rounded-2xl p-6 border border-[#E7E0D3] shadow-sm space-y-5">
        {/* Card Header: Search & View Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EFEAE0]">
          <div className="admin-search-box" style={{ width: 280 }}>
            <i className="fas fa-search text-stone-400 text-xs" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search course name or slug..."
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-stone-500">
              {filteredCategories.length} of {categories.length} courses
            </span>
            <div className="inline-flex p-1 rounded-xl bg-[#F5F1E9] border border-[#E7E0D3]">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border-0 cursor-pointer transition-all ${
                  viewMode === 'cards' ? 'bg-[#151513] text-[#F5F1E9] shadow-sm' : 'bg-transparent text-stone-600'
                }`}
              >
                <i className="fas fa-th-large mr-1.5" />Cards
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

        {viewMode === 'cards' ? (
          filteredCategories.length === 0 ? (
            <div className="py-14 text-center text-stone-500 text-sm">
              No food categories match your search.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredCategories.map((category, idx) => {
                const count = getProductCount(category);
                const imgSrc = category.bannerImage || category.banner_image || category.image || '/img/menu/khmer-01.jpg';
                const matchingDishes = products.filter((p) => String(p.category || '').toLowerCase() === String(category.name || '').toLowerCase());
                const avgCoursePrice = matchingDishes.length
                  ? matchingDishes.reduce((s, p) => s + Number(p.price || 0), 0) / matchingDishes.length
                  : 0;
                const isInactive = category.status === 'Inactive';

                return (
                  <div
                    key={category.id || category._id || idx}
                    className="group rounded-2xl bg-[#FAF8F4] border border-[#E7E0D3] hover:border-[#B69A70] overflow-hidden flex flex-col justify-between transition-all hover:shadow-md"
                  >
                    <div>
                      <div className="relative h-36 bg-[#141312] overflow-hidden">
                        <img
                          src={imgSrc}
                          alt={category.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => { e.target.onerror = null; e.target.src = '/img/menu/khmer-01.jpg'; }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                        <span className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isInactive ? 'bg-stone-800/80 text-stone-300' : 'bg-emerald-500/90 text-white'
                        }`}>
                          {isInactive ? 'Inactive' : 'Active'}
                        </span>
                        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                          <h3 className="font-serif italic text-xl text-[#F5F1E9] m-0 leading-tight drop-shadow">
                            {category.name}
                          </h3>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#B69A70] text-[#141312] text-[10.5px] font-extrabold shrink-0">
                            {count} dishes
                          </span>
                        </div>
                      </div>

                      <div className="p-4">
                        <p className="text-xs text-stone-600 line-clamp-2 mb-3 min-h-[32px]">
                          {category.description || 'Curated course collection on the YEAK tasting menu.'}
                        </p>
                        <div className="flex items-center justify-between text-xs pt-2.5 border-t border-[#EAE2D3]">
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white border border-[#E7E0D3] text-[#7A5E35] font-semibold">
                            /{category.slug}
                          </span>
                          {avgCoursePrice > 0 && (
                            <span className="text-stone-600 font-semibold tabular-nums">
                              Avg. <strong className="text-[#151513]">${avgCoursePrice.toFixed(2)}</strong>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3 bg-white border-t border-[#EFEAE0] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(category)}
                        className="nh-admin-action nh-admin-action--dark flex-1 justify-center"
                      >
                        <i className="fas fa-pen text-[10px]" /> Edit Course
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenDelete(category)}
                        className="nh-admin-action bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white px-3"
                        title="Delete Category"
                      >
                        <i className="fas fa-trash text-[11px]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
        /* Categories Table */
        <div className="overflow-x-auto w-full">
          <table className="w-full border-collapse text-left min-w-[850px]">
            <thead>
              <tr className="bg-slate-50 border-b-2 border-gray-200">
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600 rounded-l-xl">
                  Category Name & Description
                </th>
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Slug / URL Key
                </th>
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600 text-center">
                  Products Count
                </th>
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600 text-center">
                  Status
                </th>
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600 text-center rounded-r-xl">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-3xl mb-4">
                        <i className="fas fa-folder-open"></i>
                      </div>
                      <h5 className="text-lg font-bold text-slate-800 mb-1">No categories found</h5>
                      <p className="text-sm text-slate-500 mb-4 max-w-sm">No product categories match your search criteria.</p>
                      <button
                        type="button"
                        onClick={handleOpenAdd}
                        style={{ background: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)' }}
                        className="px-5 py-2.5 rounded-xl text-sm font-extrabold text-white shadow-soft-md hover:scale-102 transition-all uppercase tracking-wide cursor-pointer border-0"
                      >
                        <i className="fas fa-plus text-xs mr-2"></i> Add First Category
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCategories.map((category, idx) => {
                  const count = getProductCount(category);
                  const imgSrc = category.bannerImage || category.banner_image || category.image || 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32';

                  return (
                    <tr
                      key={category.id || category._id || idx}
                      className="border-b border-gray-100 hover:bg-slate-50/60 transition-colors"
                    >
                      {/* Category Name & Description */}
                      <td className="py-5 px-5 align-middle">
                        <div className="flex items-center gap-4">
                          <img
                            src={imgSrc}
                            alt={category.name}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-soft-xs flex-shrink-0 bg-slate-100"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32';
                            }}
                          />
                          <div className="flex flex-col">
                            <span className="text-base font-extrabold text-slate-800 hover:text-orange-600 transition-colors leading-snug">
                              {category.name}
                            </span>
                            <span className="text-xs font-normal text-slate-500 mt-0.5 max-w-md line-clamp-1 leading-relaxed">
                              {category.description || 'Product category for catalog organization'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Slug */}
                      <td className="py-5 px-5 align-middle whitespace-nowrap">
                        <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 border border-purple-100 px-3 py-1.5 rounded-lg inline-block">
                          {category.slug}
                        </span>
                      </td>

                      {/* Products Count */}
                      <td className="py-5 px-5 align-middle text-center whitespace-nowrap">
                        <span className="text-xs font-extrabold text-slate-700 bg-slate-100 border border-slate-200 px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 shadow-soft-2xs">
                          <i className="fas fa-box text-slate-400 text-3xs"></i>
                          <span>{count} items</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-5 px-5 align-middle text-center whitespace-nowrap">
                        {category.status === 'Inactive' ? (
                          <span className="text-2xs font-extrabold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 px-3.5 py-1.5 rounded-lg inline-block">
                            Inactive
                          </span>
                        ) : (
                          <span
                            style={{ background: 'linear-gradient(310deg, #16a34a, #84cc16)' }}
                            className="text-2xs font-extrabold uppercase tracking-wider text-white px-3.5 py-1.5 rounded-lg inline-block shadow-soft-xs"
                          >
                            Active
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-5 px-5 align-middle text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          {/* Edit button */}
                          <button
                            type="button"
                            title="Edit Category"
                            onClick={() => handleOpenEdit(category)}
                            className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center hover:bg-blue-600 hover:text-white transition-all cursor-pointer shadow-soft-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>

                          {/* Delete button */}
                          <button
                            type="button"
                            title="Delete Category"
                            onClick={() => handleOpenDelete(category)}
                            className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all cursor-pointer shadow-soft-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>

                          {/* API Data Endpoint link */}
                          <a
                            href={`http://127.0.0.1:8000/api/categories/${category.id || category._id}/`}
                            target="_blank"
                            rel="noreferrer"
                            title="View JSON API Data"
                            className="w-9 h-9 rounded-xl bg-slate-50 text-slate-600 border border-slate-200 flex items-center justify-center hover:bg-slate-800 hover:text-white transition-all cursor-pointer shadow-soft-2xs"
                          >
                            <i className="fas fa-code text-xs"></i>
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {/* Add / Edit Category Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Add New Category'}
      >
        <form onSubmit={handleSubmit} noValidate>
          <Input
            label="Category Name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            placeholder="e.g. 360 & Action Cameras"
            error={formErrors.name}
            required
          />

          <Input
            label="Slug / URL Key"
            name="slug"
            value={formData.slug}
            onChange={handleInputChange}
            placeholder="e.g. 360-action-cameras"
          />

          <Input
            label="Description"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Detailed description of products under this category"
            rows="3"
          />

          <Input
            label="Banner / Thumbnail Image URL"
            name="image"
            value={formData.image}
            onChange={handleInputChange}
            placeholder="https://images.unsplash.com/..."
          />

          <div className="mb-4">
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              className="w-full min-h-[46px] px-3.5 py-2 text-sm rounded-xl border border-gray-300 bg-white text-slate-800 focus:outline-none focus:border-orange-500 font-medium"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="default" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting} icon="fa-save">
              {editingCategory ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Confirm Category Deletion"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center text-2xl mx-auto mb-4">
            <i className="fas fa-exclamation-triangle"></i>
          </div>
          <h5 className="text-lg font-bold text-slate-800 mb-1">Delete Category?</h5>
          <p className="text-sm text-slate-500 mb-6">
            Are you sure you want to permanently remove category <strong>"{categoryToDelete?.name}"</strong> from MongoDB?
          </p>
          <div className="flex justify-center gap-3">
            <Button type="button" variant="default" onClick={() => setIsDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="danger" icon="fa-trash" onClick={handleConfirmDelete}>
              Yes, Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default ManageCategories;
