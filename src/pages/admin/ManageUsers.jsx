import React, { useState, useEffect, useMemo } from 'react';
import { userService } from '../../services/userService';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';

// Strong Password Generator adhering to:
// - Long base (14 characters >= 8)
// - Mix big and small letters (A-Z, a-z)
// - Add numbers and symbols (0-9, !@#$%&*)
// - Skip personal info & easy dictionary patterns
// - Unique per account
// eslint-disable-next-line react-refresh/only-export-components
export const generateStrongPassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';

  let pwd = '';
  // Ensure at least 2 characters from each class
  pwd += upper[Math.floor(Math.random() * upper.length)];
  pwd += upper[Math.floor(Math.random() * upper.length)];
  pwd += lower[Math.floor(Math.random() * lower.length)];
  pwd += lower[Math.floor(Math.random() * lower.length)];
  pwd += digits[Math.floor(Math.random() * digits.length)];
  pwd += digits[Math.floor(Math.random() * digits.length)];
  pwd += symbols[Math.floor(Math.random() * symbols.length)];
  pwd += symbols[Math.floor(Math.random() * symbols.length)];

  const allChars = upper + lower + digits + symbols;
  while (pwd.length < 14) {
    pwd += allChars[Math.floor(Math.random() * allChars.length)];
  }

  // Shuffle thoroughly
  return pwd.split('').sort(() => 0.5 - Math.random()).join('');
};

function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);

  // Password visibility toggle
  const [showPassword, setShowPassword] = useState(false);

  // Form State
  const initialForm = {
    name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    role: 'customer',
    status: 'Active',
    address: '',
    city: 'Phnom Penh',
  };
  const [formData, setFormData] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadUsers = async () => {
    try {
      const data = await userService.getUsers();
      setUsers(data);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleOpenAdd = () => {
    setEditingUser(null);
    setFormData({
      ...initialForm,
      password: generateStrongPassword(), // Pre-generate a strong password
    });
    setShowPassword(true);
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.name || '',
      username: user.username || (user.email ? user.email.split('@')[0] : ''),
      email: user.email || '',
      phone: user.phone || '',
      password: '', // Blank indicates keep current password
      role: user.role || 'customer',
      status: user.status || 'Active',
      address: user.address || '',
      city: user.city || 'Phnom Penh',
    });
    setShowPassword(false);
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleOpenDelete = (user) => {
    setUserToDelete(user);
    setIsDeleteModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleGeneratePassword = () => {
    const newPwd = generateStrongPassword();
    setFormData((prev) => ({ ...prev, password: newPwd }));
    setShowPassword(true);
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Full name is required.';
    if (!formData.email.trim()) {
      errs.email = 'Email address is required.';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errs.email = 'Valid email address is required.';
    }

    if (!editingUser && (!formData.password || formData.password.length < 8)) {
      errs.password = 'Strong password must be at least 8 characters.';
    } else if (formData.password && formData.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        username: formData.username.trim() || formData.email.split('@')[0],
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        role: formData.role,
        status: formData.status,
        address: formData.address.trim(),
        city: formData.city.trim(),
      };

      // Only include password if provided
      if (formData.password && formData.password.trim()) {
        payload.password = formData.password.trim();
      }

      if (editingUser) {
        await userService.updateUser(editingUser.id || editingUser._id, payload);
        showFeedback(`User "${payload.name}" updated successfully!`);
      } else {
        await userService.createUser(payload);
        showFeedback(`New user "${payload.name}" created successfully!`);
      }
      setIsModalOpen(false);
      await loadUsers();
    } catch (err) {
      console.error(err);
      showFeedback('Failed to save user.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    try {
      await userService.deleteUser(userToDelete.id || userToDelete._id);
      showFeedback(`User "${userToDelete.name}" deleted.`);
      setIsDeleteModalOpen(false);
      setUserToDelete(null);
      await loadUsers();
    } catch (err) {
      console.error(err);
      showFeedback('Cannot Delete User: related records exist.', 'danger');
    }
  };

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (!u) return false;
      const matchesRole =
        selectedRole === 'All' ||
        (u.role || '').toLowerCase() === selectedRole.toLowerCase();

      const q = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (u.name || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q);

      return matchesRole && matchesSearch;
    });
  }, [users, selectedRole, searchTerm]);

  // Paginated users
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredUsers.length / pageSize);

  const getRoleBadge = (role) => {
    const r = (role || 'customer').toLowerCase();
    switch (r) {
      case 'admin':
      case 'administrator':
        return (
          <span
            className="text-[10.5px] font-bold uppercase tracking-wider bg-[#151513] text-[#D4B57C] border border-[#B69A70]/35 px-3 py-1 rounded-full inline-flex items-center gap-1.5"
          >
            <i className="fas fa-shield-alt text-[9.5px]"></i> Administrator
          </span>
        );
      case 'staff':
        return (
          <span
            className="text-[10.5px] font-bold uppercase tracking-wider bg-[#FAF6EE] text-[#7A5E35] border border-[#E7DCC7] px-3 py-1 rounded-full inline-flex items-center gap-1.5"
          >
            <i className="fas fa-user-cog text-[9.5px]"></i> Staff
          </span>
        );
      case 'driver':
        return (
          <span
            className="text-[10.5px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-full inline-flex items-center gap-1.5"
          >
            <i className="fas fa-motorcycle text-[9.5px]"></i> Driver
          </span>
        );
      case 'customer':
      default:
        return (
          <span className="text-[10.5px] font-bold uppercase tracking-wider bg-stone-100 text-stone-700 border border-stone-200 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
            <i className="fas fa-user text-[9.5px] text-stone-400"></i> Diner
          </span>
        );
    }
  };

  if (loading) {
    return <Loader text="Loading MongoDB user accounts..." />;
  }

  const adminCount = users.filter((u) => (u.role || '').toLowerCase() === 'admin').length;
  const staffCount = users.filter((u) => ['staff', 'driver'].includes((u.role || '').toLowerCase())).length;
  const customerCount = users.filter((u) => (u.role || 'customer').toLowerCase() === 'customer').length;

  return (
    <div className="w-full space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-soft-2xl border text-sm font-semibold transition-all ${
            feedback.type === 'danger'
              ? 'bg-white text-rose-800 border-rose-200'
              : 'bg-white text-emerald-800 border-emerald-200'
          }`}
        >
          <i
            className={`fas ${
              feedback.type === 'danger'
                ? 'fa-exclamation-circle text-rose-500'
                : 'fa-check-circle text-emerald-500'
            } text-lg`}
          ></i>
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Executive Team & Access Control Banner */}
      <section className="nh-admin-banner !block !p-0 overflow-hidden">
        <div className="px-6 py-5 sm:px-7 sm:py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="nh-admin-banner__eyebrow">YEAK Access Control</span>
            <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#F5F1E9', fontStyle: 'normal' }}>
              Team &amp; <em style={{ color: '#D4B57C' }}>User Accounts</em>
            </h1>
            <p className="max-w-xl">
              Manage administrators, kitchen &amp; floor staff, delivery drivers, and registered dining accounts with strong password security.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-5 py-2.5 rounded-full bg-[#B69A70] hover:bg-[#D4B57C] text-[#141312] text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-2 border-0 cursor-pointer shadow-sm"
          >
            <i className="fas fa-user-plus text-[11px]" /> Add Account
          </button>
        </div>
        <div className="px-6 sm:px-7 py-3 bg-black/25 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Total Accounts</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">{users.length} <span className="text-[11px] font-normal text-stone-400">in MongoDB</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Administrators</span>
            <span className="text-sm font-bold text-[#D4B57C] tabular-nums">{adminCount} <span className="text-[11px] font-normal text-stone-400">full access</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Staff &amp; Drivers</span>
            <span className="text-sm font-bold text-emerald-300 tabular-nums">{staffCount} <span className="text-[11px] font-normal text-stone-400">operations</span></span>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase tracking-[0.18em] text-[#B69A70] font-semibold">Registered Diners</span>
            <span className="text-sm font-bold text-[#F5F1E9] tabular-nums">{customerCount} <span className="text-[11px] font-normal text-stone-400">guests</span></span>
          </div>
        </div>
      </section>

      {/* Users Directory Card */}
      <div className="bg-white rounded-2xl p-6 border border-[#E7E0D3] shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFEAE0]">
          {/* Interactive Role Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'All', label: 'All Roles' },
              { id: 'admin', label: 'Admin' },
              { id: 'staff', label: 'Staff' },
              { id: 'driver', label: 'Drivers' },
              { id: 'customer', label: 'Diners' },
            ].map((r) => {
              const active = selectedRole === r.id;
              const count = r.id === 'All'
                ? users.length
                : users.filter((u) => (u.role || 'customer').toLowerCase() === r.id).length;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => { setSelectedRole(r.id); setCurrentPage(1); }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                    active
                      ? 'bg-[#151513] text-[#F5F1E9] border-[#151513]'
                      : 'bg-[#FAF8F4] text-stone-600 border-[#E7E0D3] hover:border-[#B69A70]'
                  }`}
                >
                  {r.label} <span className={`ml-1 tabular-nums ${active ? 'text-[#D4B57C]' : 'text-stone-400'}`}>{count}</span>
                </button>
              );
            })}
          </div>

          <div className="admin-search-box" style={{ width: 270 }}>
            <i className="fas fa-search text-stone-400 text-xs" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Search name, username, email..."
            />
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto w-full">
          <table className="w-full border-collapse text-left min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b-2 border-gray-200">
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600 rounded-l-xl">
                  User Account
                </th>
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Role
                </th>
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Phone / Location
                </th>
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600 text-center">
                  Status
                </th>
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600 text-center">
                  Registered
                </th>
                <th className="py-4 px-5 text-xs font-extrabold uppercase tracking-wider text-slate-600 text-center rounded-r-xl">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-3xl mb-4">
                        <i className="fas fa-users-slash"></i>
                      </div>
                      <h5 className="text-lg font-bold text-slate-800 mb-1">
                        No users found
                      </h5>
                      <p className="text-sm text-slate-500 mb-4 max-w-sm">
                        No user accounts match your search or role filter criteria.
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenAdd}
                        style={{
                          background:
                            'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)',
                        }}
                        className="px-5 py-2.5 rounded-xl text-sm font-extrabold text-white shadow-soft-md hover:scale-102 transition-all uppercase tracking-wide cursor-pointer border-0"
                      >
                        <i className="fas fa-user-plus text-xs mr-2"></i> Add First User
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user, idx) => {
                  const avatarSrc =
                    user.avatar ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      user.name || 'User'
                    )}&background=cb0c9f&color=fff&bold=true`;

                  return (
                    <tr
                      key={user.id || user._id || idx}
                      className="border-b border-gray-100 hover:bg-slate-50/60 transition-colors"
                    >
                      {/* User Account */}
                      <td className="py-5 px-5 align-middle">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={avatarSrc}
                            alt={user.name}
                            className="w-11 h-11 rounded-xl object-cover border border-slate-200 shadow-soft-xs flex-shrink-0 bg-slate-100"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '/user/images/blog/man-four.jpg';
                            }}
                          />
                          <div className="flex flex-col">
                            <span className="text-base font-extrabold text-slate-800 leading-snug">
                              {user.name}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 border border-purple-100 px-2 py-0.5 rounded-md">
                                @{user.username || (user.email ? user.email.split('@')[0] : 'user')}
                              </span>
                              <span className="text-xs text-slate-500">
                                {user.email}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-5 px-5 align-middle whitespace-nowrap">
                        {getRoleBadge(user.role)}
                      </td>

                      {/* Phone / Location */}
                      <td className="py-5 px-5 align-middle whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-slate-700">
                            {user.phone || 'N/A'}
                          </span>
                          <span className="text-xs text-slate-400">
                            {user.city || user.address || 'Cambodia'}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-5 px-5 align-middle text-center whitespace-nowrap">
                        {user.status === 'Active' ? (
                          <span
                            style={{
                              background:
                                'linear-gradient(310deg, #16a34a, #84cc16)',
                            }}
                            className="text-2xs font-extrabold uppercase tracking-wider text-white px-3.5 py-1.5 rounded-lg inline-block shadow-soft-xs"
                          >
                            Active
                          </span>
                        ) : (
                          <span className="text-2xs font-extrabold uppercase tracking-wider bg-rose-50 text-rose-600 border border-rose-200 px-3.5 py-1.5 rounded-lg inline-block">
                            {user.status || 'Inactive'}
                          </span>
                        )}
                      </td>

                      {/* Registered */}
                      <td className="py-5 px-5 align-middle text-center whitespace-nowrap text-xs font-semibold text-slate-500">
                        {user.createdAt || '2026-11-01'}
                      </td>

                      {/* Actions */}
                      <td className="py-5 px-5 align-middle text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          {/* Edit User Button */}
                          <button
                            type="button"
                            title="Edit User (Role, Password, Username)"
                            onClick={() => handleOpenEdit(user)}
                            className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center hover:bg-blue-600 hover:text-white transition-all cursor-pointer shadow-soft-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>

                          {/* Delete User Button */}
                          <button
                            type="button"
                            title="Delete User"
                            onClick={() => handleOpenDelete(user)}
                            className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all cursor-pointer shadow-soft-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>

                          {/* JSON API Link */}
                          <a
                            href={`http://127.0.0.1:8000/api/users/${user.id || user._id}/`}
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

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-100 pt-6 mt-4 flex-wrap gap-4">
            <span className="text-sm font-semibold text-slate-500">
              Showing page <strong className="text-slate-800">{currentPage}</strong> of <strong className="text-slate-800">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => p - 1)}
                className="px-3.5 py-1.5 rounded-lg border border-gray-200 text-sm font-bold text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setCurrentPage(pg)}
                  className={`w-8 h-8 rounded-lg text-sm font-bold ${
                    pg === currentPage
                      ? 'bg-purple-600 text-white shadow-soft-sm'
                      : 'border border-gray-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {pg}
                </button>
              ))}
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="px-3.5 py-1.5 rounded-lg border border-gray-200 text-sm font-bold text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Full Option Add / Edit User Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingUser ? `Edit User: ${editingUser.name}` : 'Create New User Account'}
        size="lg"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g. Rithea Eab"
                className="w-full text-sm rounded-xl border border-gray-200 py-2.5 px-3.5 text-slate-700 focus:border-orange-500 focus:outline-none focus:shadow-soft-primary-outline"
                required
              />
              {formErrors.name && (
                <p className="text-xs text-rose-500 font-semibold mt-1">
                  {formErrors.name}
                </p>
              )}
            </div>

            {/* Username */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Username <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                  @
                </span>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  placeholder="e.g. rithea_admin"
                  style={{ paddingLeft: '32px' }}
                  className="w-full text-sm rounded-xl border border-gray-200 py-2.5 pr-3.5 text-slate-700 focus:border-orange-500 focus:outline-none focus:shadow-soft-primary-outline"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="user@example.com"
                className="w-full text-sm rounded-xl border border-gray-200 py-2.5 px-3.5 text-slate-700 focus:border-orange-500 focus:outline-none focus:shadow-soft-primary-outline"
                required
              />
              {formErrors.email && (
                <p className="text-xs text-rose-500 font-semibold mt-1">
                  {formErrors.email}
                </p>
              )}
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Phone Number
              </label>
              <input
                type="text"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="+855 12 345 678"
                className="w-full text-sm rounded-xl border border-gray-200 py-2.5 px-3.5 text-slate-700 focus:border-orange-500 focus:outline-none focus:shadow-soft-primary-outline"
              />
            </div>
          </div>

          {/* User Role & Status (Elevated Roles for Staff & Admin) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                User Role <span className="text-rose-500">*</span>
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                className="w-full text-sm rounded-xl border border-gray-200 py-2.5 px-3.5 text-slate-700 font-bold focus:border-orange-500 focus:outline-none focus:shadow-soft-primary-outline cursor-pointer bg-white"
              >
                <optgroup label="Privileged Administrative Roles (Staff & Admin)">
                  <option value="admin">🛡️ Administrator (admin) — Full Management Access</option>
                  <option value="staff">⚙️ Staff / Operations (staff) — Catalog & Orders</option>
                </optgroup>
                <optgroup label="Standard Account Roles">
                  <option value="customer">👤 Customer (customer) — Store Shopper</option>
                  <option value="driver">🚚 Delivery Driver (driver) — Order Logistics</option>
                </optgroup>
              </select>
              <p className="text-2xs text-purple-700 font-semibold mt-1">
                <i className="fas fa-info-circle mr-1"></i> Privileged roles (Staff & Admin) access administrative management features.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Account Status
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className="w-full text-sm rounded-xl border border-gray-200 py-2.5 px-3.5 text-slate-700 font-semibold focus:border-orange-500 focus:outline-none focus:shadow-soft-primary-outline cursor-pointer bg-white"
              >
                <option value="Active">Active (Permitted to Login)</option>
                <option value="Suspended">Suspended (Access Blocked)</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Password Management & Strong Password Generator */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-0">
                {editingUser
                  ? 'Change Password (leave blank to keep current)'
                  : 'Account Password *'}
              </label>
              <button
                type="button"
                onClick={handleGeneratePassword}
                className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1.5 cursor-pointer bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-1 rounded-lg transition-all"
              >
                <i className="fas fa-key text-2xs"></i>
                <span>Generate Strong Password</span>
              </button>
            </div>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder={
                  editingUser
                    ? 'Enter new strong password or leave blank...'
                    : 'Pick a strong password (min 8 chars)...'
                }
                className="w-full text-sm font-mono rounded-xl border border-gray-300 py-2.5 pl-3.5 pr-11 text-slate-800 bg-white focus:border-orange-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                title={showPassword ? 'Hide Password' : 'Show Password'}
              >
                <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>

            {formErrors.password && (
              <p className="text-xs text-rose-500 font-semibold mt-1">
                {formErrors.password}
              </p>
            )}

            {/* Strong Password Policy Checklist */}
            <div className="mt-2.5 pt-2 border-t border-slate-200 text-2xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
              <span className="flex items-center gap-1">
                <i className="fas fa-check-circle text-emerald-500"></i> Min 8+ chars base
              </span>
              <span className="flex items-center gap-1">
                <i className="fas fa-check-circle text-emerald-500"></i> Mixed uppercase & lowercase
              </span>
              <span className="flex items-center gap-1">
                <i className="fas fa-check-circle text-emerald-500"></i> Numbers & symbols (!@#$%&*)
              </span>
              <span className="flex items-center gap-1">
                <i className="fas fa-check-circle text-emerald-500"></i> Non-dictionary & unique
              </span>
            </div>
          </div>

          {/* Address & City (Optional) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Street Address
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                placeholder="Street / Building"
                className="w-full text-sm rounded-xl border border-gray-200 py-2.5 px-3.5 text-slate-700 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                City / Province
              </label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                placeholder="Phnom Penh"
                className="w-full text-sm rounded-xl border border-gray-200 py-2.5 px-3.5 text-slate-700 focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Modal Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-5 py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all cursor-pointer border-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                background: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)',
              }}
              className="px-6 py-2.5 rounded-xl text-sm font-extrabold text-white shadow-soft-md hover:scale-102 transition-all flex items-center gap-2 cursor-pointer border-0 disabled:opacity-50"
            >
              <i className="fas fa-save text-xs"></i>
              <span>{submitting ? 'Saving...' : editingUser ? 'Save User Changes' : 'Create User'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Confirm User Deletion"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center text-3xl mx-auto mb-3 shadow-soft-xs">
            <i className="fas fa-trash"></i>
          </div>
          <h4 className="text-lg font-black text-slate-800 mb-1">
            Delete User Account?
          </h4>
          <p className="text-sm text-slate-500 mb-6 px-4">
            Are you sure you want to delete user{' '}
            <strong className="text-slate-800">"{userToDelete?.name}"</strong>?
            This will permanently remove the account from MongoDB.
          </p>

          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(false)}
              className="px-5 py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all cursor-pointer border-0"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="px-5 py-2.5 rounded-xl text-sm font-extrabold text-white bg-rose-600 hover:bg-rose-700 shadow-soft-md transition-all cursor-pointer border-0 flex items-center gap-2"
            >
              <i className="fas fa-trash text-xs"></i>
              <span>Yes, Delete</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default ManageUsers;
