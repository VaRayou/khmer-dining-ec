import React, { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';

function ManageInventory() {
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'suppliers'
  const [inventory, setInventory] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals for Inventory
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustingItem, setAdjustingItem] = useState(null);
  const [adjustAmount, setAdjustAmount] = useState(5);
  const [adjustReason, setAdjustReason] = useState('Restock purchase');

  // Modals for Suppliers
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [isDeleteSupModalOpen, setIsDeleteSupModalOpen] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState(null);

  // Form states
  const initialItemForm = {
    product_name: '',
    sku: '',
    current_stock: 10,
    reorder_point: 5,
    reorder_quantity: 15,
    batch_number: 'BATCH-2026-01',
    serial_numbers: '',
    supplier_id: '',
    supplier_name: '',
    warehouse_location: 'Central Vault, Shelf A1',
    unit_cost_usd: 150.0,
  };
  const [itemFormData, setItemFormData] = useState(initialItemForm);

  const initialSupForm = {
    name: '',
    code: '',
    contact_name: '',
    email: '',
    phone: '',
    lead_time_days: 7,
    rating: 5.0,
    categories_supplied: 'Action Cameras, Rigging, Pro Audio',
    country: 'Cambodia',
    address: 'Phnom Penh, Cambodia',
    status: 'Active',
  };
  const [supFormData, setSupFormData] = useState(initialSupForm);

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3500);
  };

  const loadData = async () => {
    try {
      const [invRes, supRes] = await Promise.allSettled([
        api.get('/inventory/alerts/'),
        api.get('/inventory/suppliers/'),
      ]);

      if (invRes.status === 'fulfilled' && invRes.value.data?.success) {
        setInventory(invRes.value.data.data || []);
      }
      if (supRes.status === 'fulfilled' && supRes.value.data?.success) {
        setSuppliers(supRes.value.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load inventory data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered inventory items
  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const matchesSearch =
        (item.sku || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.product_name || item.product?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.batch_number || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'LOW' && item.is_low_stock) ||
        (statusFilter === 'IN_STOCK' && !item.is_low_stock && item.current_stock > 0) ||
        (statusFilter === 'OUT_OF_STOCK' && item.current_stock <= 0);

      return matchesSearch && matchesStatus;
    });
  }, [inventory, searchTerm, statusFilter]);

  // Filtered suppliers
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((sup) => {
      return (
        (sup.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (sup.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (sup.contact_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (sup.email || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [suppliers, searchTerm]);

  // Handle Inventory Item Submit (Create or Update)
  const handleItemSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        const id = editingItem.id || editingItem._id;
        const res = await api.put(`/inventory/items/${id}/`, itemFormData);
        if (res.data?.success) {
          showFeedback('Inventory item updated successfully!');
          setIsItemModalOpen(false);
          loadData();
        }
      } else {
        const res = await api.post('/inventory/', itemFormData);
        if (res.data?.success) {
          showFeedback('New inventory item added successfully!');
          setIsItemModalOpen(false);
          loadData();
        }
      }
    } catch (err) {
      showFeedback(err.response?.data?.message || 'Operation failed', 'danger');
    }
  };

  // Handle Quick Adjust Stock
  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustingItem) return;
    try {
      const id = adjustingItem.id || adjustingItem._id;
      const res = await api.put(`/inventory/items/${id}/`, {
        current_stock: Math.max(0, Number(adjustingItem.current_stock || 0) + Number(adjustAmount)),
      });
      if (res.data?.success) {
        showFeedback(`Stock adjusted for ${adjustingItem.sku}! New level: ${res.data.data?.current_stock}`);
        setIsAdjustModalOpen(false);
        loadData();
      }
    } catch {
      showFeedback('Failed to adjust stock', 'danger');
    }
  };

  // Handle Inventory Item Delete
  const handleDeleteItem = async () => {
    if (!itemToDelete) return;
    try {
      const id = itemToDelete.id || itemToDelete._id;
      const res = await api.delete(`/inventory/items/${id}/`);
      if (res.data?.success) {
        showFeedback('Inventory item deleted successfully!');
        setIsDeleteModalOpen(false);
        loadData();
      }
    } catch {
      showFeedback('Failed to delete inventory item', 'danger');
    }
  };

  // Handle Supplier Submit (Create or Update)
  const handleSupplierSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingSupplier) {
        const id = editingSupplier.id || editingSupplier._id;
        const res = await api.put(`/inventory/suppliers/${id}/`, supFormData);
        if (res.data?.success) {
          showFeedback('Supplier updated successfully!');
          setIsSupplierModalOpen(false);
          loadData();
        }
      } else {
        const res = await api.post('/inventory/suppliers/', supFormData);
        if (res.data?.success) {
          showFeedback('New supplier registered successfully!');
          setIsSupplierModalOpen(false);
          loadData();
        }
      }
    } catch (err) {
      showFeedback(err.response?.data?.message || 'Operation failed', 'danger');
    }
  };

  // Handle Supplier Delete
  const handleDeleteSupplier = async () => {
    if (!supplierToDelete) return;
    try {
      const id = supplierToDelete.id || supplierToDelete._id;
      const res = await api.delete(`/inventory/suppliers/${id}/`);
      if (res.data?.success) {
        showFeedback('Supplier deleted successfully!');
        setIsDeleteSupModalOpen(false);
        loadData();
      }
    } catch {
      showFeedback('Failed to delete supplier', 'danger');
    }
  };

  // Open modals helper
  const openAddInventory = () => {
    setEditingItem(null);
    setItemFormData(initialItemForm);
    setIsItemModalOpen(true);
  };

  const openEditInventory = (item) => {
    setEditingItem(item);
    setItemFormData({
      product_name: item.product_name || item.product?.name || '',
      sku: item.sku || '',
      current_stock: item.current_stock || 0,
      reorder_point: item.reorder_point || 5,
      reorder_quantity: item.reorder_quantity || 10,
      batch_number: item.batch_number || '',
      serial_numbers: Array.isArray(item.serial_numbers) ? item.serial_numbers.join(', ') : (item.serial_numbers || ''),
      supplier_id: item.supplier_id || '',
      supplier_name: item.supplier_name || item.supplier?.name || '',
      warehouse_location: item.warehouse_location || 'Central Vault, Shelf A1',
      unit_cost_usd: item.unit_cost_usd || 0.0,
    });
    setIsItemModalOpen(true);
  };

  const openAddSupplier = () => {
    setEditingSupplier(null);
    setSupFormData(initialSupForm);
    setIsSupplierModalOpen(true);
  };

  const openEditSupplier = (sup) => {
    setEditingSupplier(sup);
    setSupFormData({
      name: sup.name || '',
      code: sup.code || '',
      contact_name: sup.contact_name || '',
      email: sup.email || '',
      phone: sup.phone || '',
      lead_time_days: sup.lead_time_days || 7,
      rating: sup.rating || 5.0,
      categories_supplied: Array.isArray(sup.categories_supplied) ? sup.categories_supplied.join(', ') : (sup.categories_supplied || ''),
      country: sup.country || 'Cambodia',
      address: sup.address || '',
      status: sup.status || 'Active',
    });
    setIsSupplierModalOpen(true);
  };

  if (loading) {
    return <Loader text="Loading Inventory & Suppliers Management..." />;
  }

  const lowStockCount = inventory.filter((i) => i.is_low_stock).length;
  const totalUnits = inventory.reduce((sum, i) => sum + Number(i.current_stock || 0), 0);

  return (
    <div className="w-full">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-2xl shadow-soft-2xl border text-sm font-extrabold flex items-center gap-3 animate-fade-in ${
            feedback.type === 'danger'
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          <i className={`fas ${feedback.type === 'danger' ? 'fa-exclamation-circle' : 'fa-check-circle'} text-base`}></i>
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Top Header Card */}
      <div className="relative flex flex-col min-w-0 mb-6 bg-white border border-gray-100 shadow-soft-xl rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-gray-100">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tl from-amber-500 to-orange-400 text-white flex items-center justify-center text-xl shadow-soft-sm flex-shrink-0">
              <i className="fas fa-warehouse"></i>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-2xl font-black text-slate-800 tracking-tight mb-0">
                  Inventory & Suppliers Management
                </h4>
                {lowStockCount > 0 && (
                  <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 animate-pulse">
                    {lowStockCount} Need Restock
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-slate-400 mb-0">
                Full CRUD control for stock replenishment, batch/serial tracking, and vendor roster
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            {activeTab === 'inventory' ? (
              <button
                type="button"
                onClick={openAddInventory}
                style={{ background: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)' }}
                className="px-5 py-2.5 rounded-xl text-xs font-extrabold text-white shadow-soft-md hover:scale-102 transition-all flex items-center gap-2 uppercase tracking-wide cursor-pointer border-0"
              >
                <i className="fas fa-plus text-2xs"></i>
                <span>Add Inventory Item</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAddSupplier}
                style={{ background: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)' }}
                className="px-5 py-2.5 rounded-xl text-xs font-extrabold text-white shadow-soft-md hover:scale-102 transition-all flex items-center gap-2 uppercase tracking-wide cursor-pointer border-0"
              >
                <i className="fas fa-truck text-2xs"></i>
                <span>Register Supplier</span>
              </button>
            )}

            <a
              href="http://127.0.0.1:8000/api/inventory/alerts/"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 transition-all flex items-center gap-1.5"
            >
              <i className="fas fa-code text-2xs text-slate-500"></i>
              <span>API JSON</span>
            </a>
          </div>
        </div>

        {/* 4 Summary Stat Mini-Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-3xs uppercase font-extrabold text-slate-400 block mb-1">Tracked SKUs</span>
            <span className="text-xl font-black text-slate-800">{inventory.length} Products</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-3xs uppercase font-extrabold text-slate-400 block mb-1">Total Stock Units</span>
            <span className="text-xl font-black text-purple-700">{totalUnits} In Vault</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-3xs uppercase font-extrabold text-slate-400 block mb-1">Low-Stock Alerts</span>
            <span className="text-xl font-black text-rose-600">{lowStockCount} SKUs</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-3xs uppercase font-extrabold text-slate-400 block mb-1">Verified Suppliers</span>
            <span className="text-xl font-black text-emerald-600">{suppliers.length} Vendors</span>
          </div>
        </div>

        {/* Tab Switcher & Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-6 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setActiveTab('inventory'); setSearchTerm(''); }}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border-0 cursor-pointer ${
                activeTab === 'inventory'
                  ? 'bg-slate-900 text-white shadow-soft-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <i className="fas fa-boxes-stacked mr-1.5 text-2xs"></i>
              Inventory Items ({inventory.length})
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('suppliers'); setSearchTerm(''); }}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border-0 cursor-pointer ${
                activeTab === 'suppliers'
                  ? 'bg-slate-900 text-white shadow-soft-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <i className="fas fa-truck mr-1.5 text-2xs"></i>
              Suppliers Directory ({suppliers.length})
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                <i className="fas fa-search text-xs"></i>
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={activeTab === 'inventory' ? 'Search SKU, product, batch...' : 'Search supplier, contact, code...'}
                className="text-xs pl-8 pr-3 py-2 w-48 sm:w-64 rounded-xl border border-gray-200 bg-white text-slate-700 outline-none focus:border-orange-500 transition-all font-semibold"
              />
            </div>

            {/* Status Filter for inventory */}
            {activeTab === 'inventory' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white text-slate-700 font-bold outline-none cursor-pointer"
              >
                <option value="ALL">All Stock Statuses</option>
                <option value="LOW">Low Stock Alerts</option>
                <option value="IN_STOCK">Adequate Stock</option>
                <option value="OUT_OF_STOCK">Out of Stock</option>
              </select>
            )}
          </div>
        </div>

        {/* =========================================================================
            TAB 1: INVENTORY ITEMS TABLE
            ========================================================================= */}
        {activeTab === 'inventory' && (
          <div className="overflow-x-auto w-full mt-5">
            <table className="w-full border-collapse text-left min-w-[950px]">
              <thead>
                <tr className="bg-slate-50 border-b-2 border-gray-200">
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 rounded-l-xl">Product / SKU</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center">Stock / Reorder</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600">Batch & Serial Numbers</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600">Location / Cost</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center">Status</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No inventory records match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredInventory.map((item, idx) => (
                    <tr key={item.id || item._id || idx} className="border-b border-gray-100 hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-4 align-middle">
                        <div className="flex flex-col">
                          <span className="text-sm font-black text-slate-800">
                            {item.product_name || item.product?.name || item.sku}
                          </span>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
                              {item.sku}
                            </span>
                            <span className="text-2xs text-slate-400 font-medium">
                              {item.supplier_name || item.supplier?.name || 'Verified Vendor'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 align-middle text-center">
                        <div className="flex flex-col items-center">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-base font-black ${item.is_low_stock ? 'text-rose-600' : 'text-slate-800'}`}>
                              {item.current_stock}
                            </span>
                            <span className="text-xs text-slate-400">/</span>
                            <span className="text-xs text-slate-500 font-bold">{item.reorder_point} min</span>
                          </div>
                          <div className="w-24 h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${item.is_low_stock ? 'bg-rose-500' : 'bg-emerald-500'}`}
                              style={{ width: `${Math.min(100, (item.current_stock / Math.max(1, item.reorder_point)) * 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 align-middle">
                        <div className="flex flex-col gap-1">
                          <span className="font-mono text-2xs font-extrabold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 w-fit">
                            {item.batch_number}
                          </span>
                          <div className="flex items-center gap-1 flex-wrap">
                            {(item.serial_numbers || []).slice(0, 2).map((sn, sIdx) => (
                              <span key={sIdx} className="font-mono text-3xs font-bold bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded border border-purple-100">
                                {sn}
                              </span>
                            ))}
                            {(item.serial_numbers || []).length > 2 && (
                              <span className="text-3xs font-bold text-slate-400">
                                +{item.serial_numbers.length - 2} more
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 align-middle">
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-slate-700">{item.warehouse_location || 'Main Storage'}</span>
                          <span className="text-2xs font-black text-purple-700 mt-0.5">
                            Unit: ${Number(item.unit_cost_usd || 0).toFixed(2)}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                        <span className={`text-2xs font-black uppercase tracking-wider px-3 py-1.5 rounded-lg border inline-block ${
                          item.current_stock <= 0
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : item.is_low_stock
                              ? 'bg-rose-50 text-rose-600 border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {item.current_stock <= 0 ? 'Out of Stock' : item.is_low_stock ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>

                      <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Quick Adjust Button */}
                          <button
                            type="button"
                            title="Quick Adjust / Restock"
                            onClick={() => { setAdjustingItem(item); setIsAdjustModalOpen(true); }}
                            className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 border border-amber-200 hover:bg-amber-600 hover:text-white transition-all flex items-center justify-center cursor-pointer shadow-soft-2xs"
                          >
                            <i className="fas fa-boxes-packing text-xs"></i>
                          </button>

                          {/* Edit Item Button */}
                          <button
                            type="button"
                            title="Edit Item Details"
                            onClick={() => openEditInventory(item)}
                            className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center cursor-pointer shadow-soft-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>

                          {/* Delete Item Button */}
                          <button
                            type="button"
                            title="Delete Item"
                            onClick={() => { setItemToDelete(item); setIsDeleteModalOpen(true); }}
                            className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white transition-all flex items-center justify-center cursor-pointer shadow-soft-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* =========================================================================
            TAB 2: SUPPLIERS DIRECTORY TABLE
            ========================================================================= */}
        {activeTab === 'suppliers' && (
          <div className="overflow-x-auto w-full mt-5">
            <table className="w-full border-collapse text-left min-w-[950px]">
              <thead>
                <tr className="bg-slate-50 border-b-2 border-gray-200">
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 rounded-l-xl">Supplier Code & Name</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600">Contact Person & Email</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center">Lead Time</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center">Rating</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600">Supplied Categories</th>
                  <th className="py-3.5 px-4 text-xs font-black uppercase tracking-wider text-slate-600 text-center rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSuppliers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No suppliers found.
                    </td>
                  </tr>
                ) : (
                  filteredSuppliers.map((sup, idx) => (
                    <tr key={sup.id || sup._id || idx} className="border-b border-gray-100 hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-4 align-middle">
                        <div className="flex flex-col">
                          <span className="text-sm font-black text-slate-800">{sup.name}</span>
                          <span className="font-mono text-xs font-bold text-purple-700">{sup.code}</span>
                        </div>
                      </td>

                      <td className="py-4 px-4 align-middle">
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-700">{sup.contact_name || 'Authorized Contact'}</span>
                          <span className="text-2xs text-slate-400">{sup.email} &bull; {sup.phone}</span>
                        </div>
                      </td>

                      <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                        <span className="text-xs font-black text-slate-800 bg-slate-100 px-3 py-1 rounded-lg">
                          {sup.lead_time_days} Days
                        </span>
                      </td>

                      <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                        <span className="text-xs font-black text-amber-500 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                          <i className="fas fa-star text-2xs"></i>
                          <span>{Number(sup.rating || 5.0).toFixed(1)}</span>
                        </span>
                      </td>

                      <td className="py-4 px-4 align-middle">
                        <div className="flex items-center gap-1 flex-wrap">
                          {(Array.isArray(sup.categories_supplied) ? sup.categories_supplied : [sup.categories_supplied]).map((cat, cIdx) => (
                            <span key={cIdx} className="text-3xs font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                              {cat}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-4 px-4 align-middle text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Edit Supplier */}
                          <button
                            type="button"
                            title="Edit Supplier"
                            onClick={() => openEditSupplier(sup)}
                            className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center cursor-pointer shadow-soft-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>

                          {/* Delete Supplier */}
                          <button
                            type="button"
                            title="Delete Supplier"
                            onClick={() => { setSupplierToDelete(sup); setIsDeleteSupModalOpen(true); }}
                            className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white transition-all flex items-center justify-center cursor-pointer shadow-soft-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* =========================================================================
          MODALS: INVENTORY ITEM ADD / EDIT
          ========================================================================= */}
      <Modal
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        title={editingItem ? `Edit Inventory: ${editingItem.sku}` : 'Add New Inventory Item'}
        size="lg"
      >
        <form onSubmit={handleItemSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Product SKU *</label>
              <input
                type="text"
                required
                value={itemFormData.sku}
                onChange={(e) => setItemFormData({ ...itemFormData, sku: e.target.value })}
                placeholder="e.g. INSTA360-X4-PRO"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Product Name</label>
              <input
                type="text"
                value={itemFormData.product_name}
                onChange={(e) => setItemFormData({ ...itemFormData, product_name: e.target.value })}
                placeholder="e.g. Insta360 X4 8K Camera"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Current Stock *</label>
              <input
                type="number"
                min="0"
                required
                value={itemFormData.current_stock}
                onChange={(e) => setItemFormData({ ...itemFormData, current_stock: e.target.value })}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Reorder Point *</label>
              <input
                type="number"
                min="1"
                required
                value={itemFormData.reorder_point}
                onChange={(e) => setItemFormData({ ...itemFormData, reorder_point: e.target.value })}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Unit Cost (USD)</label>
              <input
                type="number"
                step="0.01"
                value={itemFormData.unit_cost_usd}
                onChange={(e) => setItemFormData({ ...itemFormData, unit_cost_usd: e.target.value })}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Batch Number</label>
              <input
                type="text"
                value={itemFormData.batch_number}
                onChange={(e) => setItemFormData({ ...itemFormData, batch_number: e.target.value })}
                placeholder="e.g. BATCH-2026-X4-01"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Supplier</label>
              <select
                value={itemFormData.supplier_id}
                onChange={(e) => {
                  const sel = suppliers.find((s) => s.id === e.target.value || s._id === e.target.value);
                  setItemFormData({
                    ...itemFormData,
                    supplier_id: e.target.value,
                    supplier_name: sel ? sel.name : itemFormData.supplier_name,
                  });
                }}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-semibold"
              >
                <option value="">Select a Verified Supplier</option>
                {suppliers.map((s) => (
                  <option key={s.id || s._id} value={s.id || s._id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Serial Numbers (Comma-separated for unit tracking)
            </label>
            <input
              type="text"
              value={itemFormData.serial_numbers}
              onChange={(e) => setItemFormData({ ...itemFormData, serial_numbers: e.target.value })}
              placeholder="e.g. SN-X4-001, SN-X4-002, SN-X4-003"
              className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Warehouse Location</label>
            <input
              type="text"
              value={itemFormData.warehouse_location}
              onChange={(e) => setItemFormData({ ...itemFormData, warehouse_location: e.target.value })}
              placeholder="e.g. Main Vault, Shelf A3"
              className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsItemModalOpen(false)}
              className="px-5 py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer border-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ background: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)' }}
              className="px-6 py-2.5 rounded-xl text-sm font-black text-white shadow-soft-md hover:scale-102 transition-all cursor-pointer border-0 uppercase tracking-wider"
            >
              {editingItem ? 'Save Changes' : 'Create Inventory Item'}
            </button>
          </div>
        </form>
      </Modal>

      {/* =========================================================================
          MODALS: QUICK ADJUST STOCK
          ========================================================================= */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title={`Adjust Stock: ${adjustingItem?.sku || ''}`}
        size="sm"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          <p className="text-xs text-slate-500">
            Current stock level: <strong className="text-slate-900 text-sm">{adjustingItem?.current_stock}</strong> units.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Stock Adjustment (+/- Units)</label>
            <input
              type="number"
              required
              value={adjustAmount}
              onChange={(e) => setAdjustAmount(e.target.value)}
              className="w-full text-base px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-black"
            />
            <span className="text-3xs text-slate-400 mt-1 block">
              Enter positive number to restock (e.g. +10) or negative to deduct (e.g. -2).
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Reason / Note</label>
            <input
              type="text"
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsAdjustModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer border-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-black text-white bg-slate-900 hover:bg-slate-800 cursor-pointer border-0"
            >
              Apply Adjustment
            </button>
          </div>
        </form>
      </Modal>

      {/* =========================================================================
          MODALS: DELETE INVENTORY CONFIRMATION
          ========================================================================= */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Confirm Inventory Deletion"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center text-2xl mx-auto mb-3">
            <i className="fas fa-trash"></i>
          </div>
          <h4 className="text-base font-black text-slate-800 mb-1">Delete inventory record?</h4>
          <p className="text-xs text-slate-500 mb-6">
            Are you sure you want to remove SKU <strong className="text-slate-900">"{itemToDelete?.sku}"</strong>? This will permanently delete stock telemetry.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-bold bg-slate-100 text-slate-600 cursor-pointer border-0"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteItem}
              className="px-5 py-2 rounded-xl text-sm font-black text-white bg-rose-600 hover:bg-rose-700 cursor-pointer border-0"
            >
              Yes, Delete
            </button>
          </div>
        </div>
      </Modal>

      {/* =========================================================================
          MODALS: SUPPLIER ADD / EDIT
          ========================================================================= */}
      <Modal
        isOpen={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        title={editingSupplier ? `Edit Supplier: ${editingSupplier.name}` : 'Register New Supplier'}
        size="lg"
      >
        <form onSubmit={handleSupplierSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Supplier Name *</label>
              <input
                type="text"
                required
                value={supFormData.name}
                onChange={(e) => setSupFormData({ ...supFormData, name: e.target.value })}
                placeholder="e.g. Sony Imaging APAC"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Supplier Code *</label>
              <input
                type="text"
                required
                value={supFormData.code}
                onChange={(e) => setSupFormData({ ...supFormData, code: e.target.value })}
                placeholder="e.g. SUP-SONY-ASIA"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Contact Person</label>
              <input
                type="text"
                value={supFormData.contact_name}
                onChange={(e) => setSupFormData({ ...supFormData, contact_name: e.target.value })}
                placeholder="Representative Name"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email</label>
              <input
                type="email"
                value={supFormData.email}
                onChange={(e) => setSupFormData({ ...supFormData, email: e.target.value })}
                placeholder="vendor@company.com"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Phone</label>
              <input
                type="text"
                value={supFormData.phone}
                onChange={(e) => setSupFormData({ ...supFormData, phone: e.target.value })}
                placeholder="+855 12 000 000"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Lead Time (Days)</label>
              <input
                type="number"
                min="1"
                value={supFormData.lead_time_days}
                onChange={(e) => setSupFormData({ ...supFormData, lead_time_days: e.target.value })}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Quality Rating (1 - 5)</label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={supFormData.rating}
                onChange={(e) => setSupFormData({ ...supFormData, rating: e.target.value })}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500 font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Supplied Categories (Comma-separated)
            </label>
            <input
              type="text"
              value={supFormData.categories_supplied}
              onChange={(e) => setSupFormData({ ...supFormData, categories_supplied: e.target.value })}
              placeholder="e.g. Action Cameras, 360 Lenses, Rigging"
              className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Address / Country</label>
            <input
              type="text"
              value={supFormData.address}
              onChange={(e) => setSupFormData({ ...supFormData, address: e.target.value })}
              placeholder="e.g. Phnom Penh, Cambodia"
              className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsSupplierModalOpen(false)}
              className="px-5 py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer border-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ background: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)' }}
              className="px-6 py-2.5 rounded-xl text-sm font-black text-white shadow-soft-md hover:scale-102 transition-all cursor-pointer border-0 uppercase tracking-wider"
            >
              {editingSupplier ? 'Save Supplier' : 'Register Supplier'}
            </button>
          </div>
        </form>
      </Modal>

      {/* =========================================================================
          MODALS: DELETE SUPPLIER CONFIRMATION
          ========================================================================= */}
      <Modal
        isOpen={isDeleteSupModalOpen}
        onClose={() => setIsDeleteSupModalOpen(false)}
        title="Confirm Supplier Deletion"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center text-2xl mx-auto mb-3">
            <i className="fas fa-trash"></i>
          </div>
          <h4 className="text-base font-black text-slate-800 mb-1">Delete supplier?</h4>
          <p className="text-xs text-slate-500 mb-6">
            Are you sure you want to remove vendor <strong className="text-slate-900">"{supplierToDelete?.name}"</strong>?
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setIsDeleteSupModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-bold bg-slate-100 text-slate-600 cursor-pointer border-0"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteSupplier}
              className="px-5 py-2 rounded-xl text-sm font-black text-white bg-rose-600 hover:bg-rose-700 cursor-pointer border-0"
            >
              Yes, Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default ManageInventory;
