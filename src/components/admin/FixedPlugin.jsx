import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const ACCENT_COLORS = [
  {
    name: 'Purple & Pink',
    gradient: 'linear-gradient(310deg, #7928ca 0%, #ff0080 100%)',
    title: 'Purple & Pink (Default)',
  },
  {
    name: 'Bakong Red',
    gradient: 'linear-gradient(310deg, #dc2626 0%, #f43f5e 100%)',
    title: 'Bakong Red',
  },
  {
    name: 'Cyan & Blue',
    gradient: 'linear-gradient(310deg, #2563eb 0%, #06b6d4 100%)',
    title: 'Cyan & Blue',
  },
  {
    name: 'Emerald & Lime',
    gradient: 'linear-gradient(310deg, #16a34a 0%, #84cc16 100%)',
    title: 'Emerald & Lime',
  },
  {
    name: 'Dark Slate',
    gradient: 'linear-gradient(310deg, #0f172a 0%, #334155 100%)',
    title: 'Dark Slate',
  },
  {
    name: 'Sunset Orange',
    gradient: 'linear-gradient(310deg, #ea580c 0%, #f59e0b 100%)',
    title: 'Sunset Orange',
  },
];

function FixedPlugin() {
  const [isOpen, setIsOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [activeAccent, setActiveAccent] = useState('Sunset Orange');
  const [sidenavBg, setSidenavBg] = useState('white');
  const [navbarFixed, setNavbarFixed] = useState(false);

  useEffect(() => {
    // Check Dark Mode
    const isDarkMode = document.documentElement.classList.contains('dark') || localStorage.getItem('theme') === 'dark';
    setIsDark(isDarkMode);

    // Check Sidenav BG
    const savedSidenavBg = localStorage.getItem('sidenavBg') || 'white';
    setSidenavBg(savedSidenavBg);

    // Check Accent
    const savedAccent = localStorage.getItem('sidebarAccentName') || 'Sunset Orange';
    setActiveAccent(savedAccent);

    // Check Navbar Fixed
    const savedNavbarFixed = localStorage.getItem('navbarFixed') === 'true';
    setNavbarFixed(savedNavbarFixed);
  }, []);

  const handleToggleTheme = (mode) => {
    const html = document.documentElement;
    if (mode === 'dark') {
      html.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    } else {
      html.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    }
  };

  const handleSelectAccent = (color) => {
    setActiveAccent(color.name);
    localStorage.setItem('sidebarAccentGradient', color.gradient);
    localStorage.setItem('sidebarAccentName', color.name);

    // Apply to active icons dynamically
    const activeIcons = document.querySelectorAll('#sidenav-main [data-active-icon], #sidenav-main li a div.bg-gradient-to-tl');
    activeIcons.forEach((el) => {
      el.style.background = color.gradient;
      el.style.backgroundImage = color.gradient;
    });
  };

  const handleToggleSidenavBg = (type) => {
    setSidenavBg(type);
    localStorage.setItem('sidenavBg', type);
    const sidenav = document.getElementById('sidenav-main');
    if (sidenav) {
      if (type === 'transparent') {
        sidenav.style.backgroundColor = 'transparent';
        sidenav.style.boxShadow = 'none';
        sidenav.style.border = 'none';
      } else {
        sidenav.style.backgroundColor = '';
        sidenav.style.boxShadow = '';
        sidenav.style.border = '';
      }
    }
  };

  const handleToggleNavbarFixed = (checked) => {
    setNavbarFixed(checked);
    localStorage.setItem('navbarFixed', checked ? 'true' : 'false');
    const navbar = document.querySelector('[navbar-main]');
    if (navbar) {
      if (checked) {
        navbar.classList.add('sticky', 'top-3.5', 'z-sticky', 'backdrop-blur-2xl', 'bg-white/80', 'shadow-soft-sm');
      } else {
        navbar.classList.remove('sticky', 'top-3.5', 'z-sticky', 'backdrop-blur-2xl', 'bg-white/80', 'shadow-soft-sm');
      }
    }
  };

  return (
    <div id="fixed-plugin-wrapper" className="fixed-plugin">
      {/* 1. Floating Circular Settings Button (Bottom Right) */}
      <button
        type="button"
        id="fixed-plugin-button"
        onClick={() => setIsOpen(!isOpen)}
        className="btn-fixed-floating"
        title="UI & Theme Settings"
        aria-label="UI & Theme Settings"
      >
        <i className="fa fa-cog text-xl"></i>
      </button>

      {/* 2. Slide-out Settings Drawer */}
      <div
        id="fixed-plugin-card"
        className={`z-sticky shadow-soft-3xl w-90 ease-soft fixed top-0 flex h-full flex-col break-words rounded-none border-0 bg-white/95 bg-clip-border px-6 backdrop-blur-2xl backdrop-saturate-200 duration-300 dark:bg-slate-900/95 dark:text-slate-200 ${
          isOpen ? 'right-0' : '-right-90 pointer-events-none'
        }`}
        style={{ zIndex: 100000 }}
      >
        {/* Drawer Header */}
        <div className="pt-6 pb-2 flex items-center justify-between border-b border-gray-100 dark:border-slate-800">
          <div>
            <h5 className="mt-2 mb-0 font-bold text-slate-800 dark:text-slate-100 text-lg">UI & Theme Settings</h5>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">Configure appearance & color palette</p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="modal-close-icon text-slate-400 hover:text-slate-700"
            title="Close Settings"
          >
            <i className="fa fa-times text-sm"></i>
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-auto py-4 overflow-y-auto no-scrollbar space-y-5">
          {/* 1. Dark / Light Mode Card */}
          <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/60">
            <div className="flex items-center justify-between mb-1">
              <h6 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-0">
                Dark / Light Mode
              </h6>
              <span
                className={`text-2xs font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                  isDark
                    ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                    : 'bg-purple-100 text-purple-700 border border-purple-200'
                }`}
              >
                {isDark ? 'Dark' : 'Light'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Switch between crisp light and modern deep dark theme.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleToggleTheme('light')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  !isDark
                    ? 'btn-purple border-0 shadow-soft-sm text-white'
                    : 'btn-secondary-flat text-slate-400'
                }`}
              >
                <i className="fas fa-sun text-amber-500"></i> Light
              </button>
              <button
                type="button"
                onClick={() => handleToggleTheme('dark')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  isDark
                    ? 'btn-purple border-0 shadow-soft-sm text-white'
                    : 'btn-secondary-flat text-slate-600'
                }`}
              >
                <i className="fas fa-moon text-indigo-400"></i> Dark
              </button>
            </div>
          </div>

          {/* 2. Sidebar Accent Colors */}
          <div>
            <h6 className="mb-0 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Sidebar Accent Colors
            </h6>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2.5">Choose your favorite gradient theme</p>
            <div className="flex items-center gap-2.5 py-1">
              {ACCENT_COLORS.map((c) => (
                <span
                  key={c.name}
                  onClick={() => handleSelectAccent(c)}
                  style={{ background: c.gradient }}
                  title={c.title}
                  className={`accent-color-dot cursor-pointer transition-transform duration-200 ${
                    activeAccent === c.name ? 'scale-125 ring-2 ring-offset-2 ring-purple-600' : 'hover:scale-110'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* 3. Sidenav Background */}
          <div>
            <h6 className="mb-0 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Sidenav Background
            </h6>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2.5">
              Choose between transparent or solid white.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleToggleSidenavBg('transparent')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold uppercase transition-all flex items-center justify-center ${
                  sidenavBg === 'transparent' ? 'btn-purple text-white' : 'btn-secondary-flat'
                }`}
              >
                Transparent
              </button>
              <button
                type="button"
                onClick={() => handleToggleSidenavBg('white')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold uppercase transition-all flex items-center justify-center ${
                  sidenavBg === 'white' ? 'btn-purple text-white' : 'btn-secondary-flat'
                }`}
              >
                White
              </button>
            </div>
          </div>

          {/* 4. Navbar Fixed */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/60">
            <div>
              <h6 className="mb-0 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Navbar Fixed
              </h6>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">Stick header when scrolling</p>
            </div>
            <div>
              <input
                type="checkbox"
                checked={navbarFixed}
                onChange={(e) => handleToggleNavbarFixed(e.target.checked)}
                className="w-5 h-5 accent-purple-600 cursor-pointer"
              />
            </div>
          </div>

          <hr className="h-px bg-gray-200 dark:bg-slate-700 my-4" />

          {/* 5. Quick Shortcuts */}
          <div className="space-y-2.5">
            <Link
              to="/admin/settings"
              onClick={() => setIsOpen(false)}
              className="btn-purple w-full py-2.5 font-bold uppercase tracking-wider text-white rounded-xl shadow-soft-md text-xs hover:scale-102 transition-all flex items-center justify-center gap-2"
            >
              <i className="fas fa-book text-xs"></i> View API Documentation
            </Link>
            <Link
              to="/admin/payments"
              onClick={() => setIsOpen(false)}
              className="btn-secondary-flat w-full py-2.5 font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 rounded-xl text-xs hover:scale-102 transition-all flex items-center justify-center gap-2"
            >
              <i className="fas fa-qrcode text-xs text-rose-500"></i> Test Bakong KHQR
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FixedPlugin;
