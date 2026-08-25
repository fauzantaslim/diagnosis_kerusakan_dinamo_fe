import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';

/**
 * @fileoverview Layout utama aplikasi (AppLayout) yang menyediakan struktur halaman
 * lengkap dengan navigasi header responsif, sidebar mobile, dan footer.
 * @module layouts/AppLayout
 */

/**
 * @typedef {object} NavLink
 * @property {string} path  - Path URL tujuan navigasi.
 * @property {string} label - Teks label yang ditampilkan di menu navigasi.
 */

/**
 * Komponen layout utama untuk halaman-halaman yang memerlukan autentikasi.
 *
 * Menyediakan:
 * - **Header** sticky dengan logo, navigasi desktop, info user, dan tombol logout.
 * - **Sidebar mobile** slide-in dari kanan dengan backdrop overlay.
 * - **Main content area** yang membungkus `children`.
 * - **Footer** dengan informasi hak cipta.
 *
 * Data user (nama lengkap dan inisial) dibaca dari `localStorage['current_user']`.
 * Logout akan menghapus `access_token` dan `current_user` dari `localStorage`
 * kemudian mengarahkan ke halaman `/login`.
 *
 * @component
 * @param {object}          props           - Props komponen.
 * @param {React.ReactNode} props.children  - Konten halaman yang akan dirender di area utama.
 * @returns {JSX.Element} Struktur halaman lengkap dengan header, sidebar, content, dan footer.
 *
 * @example
 * <AppLayout>
 *   <h1>Selamat Datang</h1>
 *   <p>Konten halaman di sini.</p>
 * </AppLayout>
 */
const AppLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const handleLogout = async () => {
    try {
      await fetch('http://127.0.0.1:5000/auth/logout', {
        method: 'POST',
      });
    } catch (err) {
      console.error('Logout API failed:', err);
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('current_user');
    navigate('/login');
  };

  // User data & role
  const currentUser = JSON.parse(localStorage.getItem('current_user') || '{"nama_lengkap": "User", "role": "user"}');
  const isAdmin = currentUser.role === 'admin';
  const nameParts = currentUser.nama_lengkap.split(' ');
  const firstName = nameParts[0].toUpperCase();
  const initials = nameParts.length > 1 
    ? (nameParts[0][0] + nameParts[1][0]).toUpperCase()
    : firstName.slice(0, 2);

  // Daftar halaman yang boleh diakses per role
  const ADMIN_ROUTES  = ['/dashboard', '/dataset', '/evaluation'];
  const USER_ROUTES   = ['/dashboard', '/identify', '/history'];
  const allowedRoutes = isAdmin ? ADMIN_ROUTES : USER_ROUTES;

  // Redirect jika halaman yang dibuka tidak sesuai role
  useEffect(() => {
    const currentPath = location.pathname;
    // cek apakah path ini masuk di allowed routes (prefix match)
    const isAllowed = allowedRoutes.some(r => currentPath.startsWith(r));
    if (!isAllowed) {
      navigate('/dashboard', { replace: true });
    }
  }, [location.pathname]);

  // Nav links sesuai role
  const navLinks = isAdmin
    ? [
        { path: '/dashboard',  label: 'Home'          },
        { path: '/dataset',    label: 'Dataset'        },
        { path: '/evaluation', label: 'Evaluasi Model' },
      ]
    : [
        { path: '/dashboard', label: 'Home'          },
        { path: '/identify',  label: 'Identifikasi'  },
        { path: '/history',   label: 'Riwayat'       },
      ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Navbar Component */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl w-full mx-auto px-8 lg:px-12 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className="w-10 h-10 bg-blue-600 text-white flex items-center justify-center font-display font-bold text-xl rotate-45 hover:bg-white hover:text-blue-600 transition-colors">
              <span className="-rotate-45">D</span>
            </Link>
            <nav className="ml-8 hidden md:flex space-x-8 text-sm font-mono tracking-widest uppercase">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`pb-1 transition-colors ${
                      isActive ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center space-x-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full border border-blue-600/50 flex items-center justify-center font-mono text-xs text-blue-600 bg-white">
                {initials}
              </div>
              <div className="hidden sm:flex flex-col gap-0.5">
                <span className="font-mono text-xs tracking-wider">Halo: {firstName}</span>
                {isAdmin && (
                  <span className="font-mono text-[9px] tracking-widest uppercase px-1.5 py-0.5 bg-blue-600 text-white rounded-sm leading-none w-fit">
                    Admin
                  </span>
                )}
              </div>
            </div>
            <div className="hidden md:block w-32">
              <Button
                type="button"
                onClick={handleLogout}
                className="border !bg-white !text-slate-600 !border-slate-200 hover:!text-red-600 hover:!border-red-600/50 !py-2 !px-4 !text-xs"
              >
                Logout
              </Button>
            </div>
            <button onClick={toggleSidebar} className="md:hidden text-slate-800 hover:text-blue-600 transition-colors focus:outline-none">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Backdrop */}
      <div 
        className={`fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100 block' : 'opacity-0 hidden'}`} 
        onClick={toggleSidebar}
      ></div>

      {/* Mobile Sidebar */}
      <div className={`fixed top-0 right-0 w-64 h-full bg-white z-[70] transform transition-transform duration-300 shadow-2xl flex flex-col ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <div className="w-8 h-8 bg-blue-600 text-white flex items-center justify-center font-display font-bold text-lg rotate-45">
            <span className="-rotate-45">D</span>
          </div>
          <button onClick={toggleSidebar} className="text-slate-500 hover:text-blue-600 transition-colors focus:outline-none">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
        <div className="p-6 flex-grow flex flex-col gap-6 font-mono text-sm uppercase tracking-widest">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={toggleSidebar}
                className={`transition-colors ${
                  isActive ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
        <div className="p-6 border-t border-slate-200 flex flex-col gap-4 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full border border-blue-600/50 flex items-center justify-center font-mono text-xs text-blue-600 bg-white">
              {initials}
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-xs tracking-wider text-slate-700">Halo: {firstName}</span>
              {isAdmin && (
                <span className="font-mono text-[9px] tracking-widest uppercase px-1.5 py-0.5 bg-blue-600 text-white rounded-sm leading-none w-fit">
                  Admin
                </span>
              )}
            </div>
          </div>
          <div className="w-full">
            <Button
              type="button"
              onClick={() => { toggleSidebar(); handleLogout(); }}
              className="border !bg-white !text-slate-600 !border-slate-200 hover:!text-red-600 hover:!border-red-600/50 !py-3 !px-4 !text-xs"
            >
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col max-w-7xl w-full mx-auto px-8 lg:px-12 py-8 lg:py-12">
        {children}
      </div>

      {/* Footer Component */}
      <footer className="border-t border-slate-200 mt-auto bg-white/80">
        <div className="max-w-7xl w-full mx-auto px-8 lg:px-12 py-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="font-mono text-[10px] text-slate-400 tracking-widest uppercase">
            © 2026 Sistem Diagnosis Dinamo Industri
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AppLayout;
