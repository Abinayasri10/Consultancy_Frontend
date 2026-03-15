// src/components/Navigation.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, ShieldCheck, Languages } from "lucide-react";
import { useTranslation } from "react-i18next";

function Navigation({ isAdminLoggedIn }) {
  const { t, i18n } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'ta' : 'en';
    i18n.changeLanguage(newLang);
  };

  const handleAdminLogout = () => {
    localStorage.removeItem("adminToken");
    setMenuOpen(false);
    navigate("/");
  };

  const closeMenus = () => setMenuOpen(false);

  const publicLinkClass =
    "text-slate-700 font-medium text-sm px-3 py-2 rounded-lg transition-all hover:bg-slate-100 hover:text-emerald-600 whitespace-nowrap";

  const adminLinkClass =
    "text-emerald-700 font-semibold text-sm px-4 py-2 rounded-lg transition-all hover:bg-emerald-50 hover:text-emerald-800 whitespace-nowrap flex items-center gap-1.5";

  const adminLogoutClass =
    "flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors";

  return (
    <nav className="sticky top-0 z-[2000] w-full bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-6 flex items-center justify-between h-16 sm:h-20">
        {/* LOGO */}
        <Link to="/" className="flex flex-col leading-none min-w-fit" onClick={closeMenus}>
          <span className="text-xl sm:text-2xl font-black text-[#406661] uppercase tracking-tighter">
            Anand Agro
          </span>
          <span className="text-[9px] sm:text-[10px] font-bold text-[#2aa904] tracking-[2px] mt-0.5 text-center">
            Agencies
          </span>
        </Link>

        {/* RIGHT SIDE ACTIONS */}
        <div className="flex items-center gap-2 lg:order-2">
          {/* Language Toggle */}
          <button 
            onClick={toggleLanguage}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-600 transition-all font-bold text-xs uppercase"
          >
            <Languages size={18} />
            <span>{i18n.language === 'en' ? 'தமிழ்' : 'English'}</span>
          </button>

          {/* MOBILE MENU TOGGLE */}
          <button className="lg:hidden p-2 text-[#406661]" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>

        {/* NAVIGATION LINKS */}
        <ul
          className={`
            fixed lg:static top-16 sm:top-20 left-0 w-full lg:w-auto h-[calc(100vh-4rem)] sm:h-[calc(100vh-5rem)] lg:h-auto 
            bg-white lg:bg-transparent flex flex-col lg:flex-row items-center lg:items-center p-8 lg:p-0 gap-5 lg:gap-2
            transition-transform duration-300 ease-in-out z-50 overflow-y-auto lg:overflow-visible lg:order-1
            ${menuOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}
          `}
        >
          {isAdminLoggedIn ? (
            // ── ADMIN MODE ──────────────────────────────────────────────
            <>
              <li className="w-full lg:w-auto border-t lg:border-t-0 border-slate-200 pt-4 lg:pt-0 mt-2 lg:mt-0 lg:ml-4">
                <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50/70 rounded-lg text-emerald-700 font-semibold">
                  <ShieldCheck size={18} />
                  {t('nav.admin_mode')}
                </div>
              </li>

              <li>
                <Link to="/admin/dashboard" className={adminLinkClass} onClick={closeMenus}>
                  {t('nav.dashboard')}
                </Link>
              </li>

              <li>
                <Link to="/admin/inventory" className={adminLinkClass} onClick={closeMenus}>
                  {t('nav.inventory')}
                </Link>
              </li>
              <li>
                <Link to="/admin/sales" className={adminLinkClass} onClick={closeMenus}>
                  {t('nav.sales')}
                </Link>
              </li>
              <li>
                <Link to="/admin/reports/government" className={adminLinkClass} onClick={closeMenus}>
                  {t('nav.reports')}
                </Link>
              </li>

              <li className="mt-6 lg:mt-0 lg:ml-6">
                <button className={adminLogoutClass} onClick={() => {
                  localStorage.removeItem("adminToken");
                  window.location.href = "/admin/login";
                }}>
                  <LogOut size={16} />
                  {t('nav.logout')}
                </button>
              </li>
            </>
          ) : (
            // ── PUBLIC / NORMAL VISITOR ────────────────────────────────
            <>
              <li><Link to="/" className={publicLinkClass} onClick={closeMenus}>{t('nav.home')}</Link></li>
              <li><Link to="/products" className={publicLinkClass} onClick={closeMenus}>{t('nav.products')}</Link></li>
              <li><Link to="/pesticides" className={publicLinkClass} onClick={closeMenus}>{t('nav.pesticides')}</Link></li>
              <li><Link to="/billing" className={publicLinkClass} onClick={closeMenus}>{t('nav.billing')}</Link></li>
              <li><Link to="/recommendation" className={publicLinkClass} onClick={closeMenus}>{t('nav.recommendations')}</Link></li>

              <li className="mt-6 lg:mt-0 lg:ml-4">
                <Link
                  to="/admin/login"
                  className="px-6 py-3 rounded-xl font-bold text-sm bg-[#2aa904] text-white hover:bg-emerald-700 transition-all shadow-md shadow-emerald-200/40"
                  onClick={closeMenus}
                >
                  {t('nav.admin_login')}
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}

export default Navigation;