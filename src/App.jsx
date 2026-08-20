import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/app/Dashboard';
import Identify from './pages/app/Identify';
import IdentifyDetail from './pages/app/IdentifyDetail';
import History from './pages/app/History';
import Dataset from './pages/app/Dataset';
import Evaluation from './pages/app/Evaluation';
import './App.css';

/**
 * @fileoverview Entry point utama aplikasi React.
 * Mendefinisikan routing, guard autentikasi, dan struktur navigasi seluruh aplikasi
 * Sistem Diagnosis Kerusakan Dinamo Industri.
 * @module App
 */

/**
 * Memeriksa apakah sebuah JWT token sudah kedaluwarsa.
 *
 * Mem-decode payload JWT (bagian kedua, base64) dan membandingkan
 * nilai `exp` (dalam detik) dengan waktu saat ini.
 *
 * @param {string} token - String JWT yang akan diperiksa.
 * @returns {boolean} `true` jika token sudah kedaluwarsa atau tidak valid; `false` jika masih berlaku.
 */

// Helper to check token expiration
const isTokenExpired = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    // payload.exp is in seconds
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      return true;
    }
    return false;
  } catch (e) {
    return true; // invalid token
  }
};

/**
 * Komponen route guard untuk halaman yang memerlukan autentikasi.
 *
 * Jika token tidak ada atau sudah kedaluwarsa, token akan dihapus dari
 * `localStorage` dan pengguna diarahkan ke `/login`.
 *
 * @component
 * @param {object}          props          - Props komponen.
 * @param {React.ReactNode} props.children - Elemen halaman yang dilindungi.
 * @returns {JSX.Element} Children jika terautentikasi, atau `<Navigate to="/login" />` jika tidak.
 */
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('access_token');
  
  if (!token || isTokenExpired(token)) {
    // If expired, clear storage and redirect
    if (token) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
    }
    return <Navigate to="/login" replace />;
  }
  return children;
};

/**
 * Komponen route guard untuk halaman autentikasi (login & register).
 *
 * Jika pengguna sudah login dengan token yang valid, mereka akan otomatis
 * diarahkan ke `/dashboard` sehingga tidak perlu login ulang.
 *
 * @component
 * @param {object}          props          - Props komponen.
 * @param {React.ReactNode} props.children - Elemen halaman autentikasi.
 * @returns {JSX.Element} Children jika belum login, atau `<Navigate to="/dashboard" />` jika sudah.
 */
const AuthRoute = ({ children }) => {
  const token = localStorage.getItem('access_token');
  if (token && !isTokenExpired(token)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

/**
 * Komponen root aplikasi yang mengelola konfigurasi routing.
 *
 * Mendefinisikan semua route dengan pola:
 * - Route autentikasi (`/login`, `/register`) dibungkus `AuthRoute`.
 * - Route aplikasi (`/dashboard`, `/identify`, dll.) dibungkus `ProtectedRoute`.
 * - Route default (`/`) dialihkan ke `/login`.
 *
 * @component
 * @returns {JSX.Element} Provider router dengan definisi route lengkap.
 */
function App() {
  return (
    <Router>
      <Routes>
        {/* Auth Routes */}
        <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
        <Route path="/register" element={<AuthRoute><Register /></AuthRoute>} />
        
        {/* App Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/identify" element={<ProtectedRoute><Identify /></ProtectedRoute>} />
        <Route path="/identify/detail/:sessionId" element={<ProtectedRoute><IdentifyDetail /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="/dataset" element={<ProtectedRoute><Dataset /></ProtectedRoute>} />
        <Route path="/evaluation" element={<ProtectedRoute><Evaluation /></ProtectedRoute>} />
        
        {/* Default redirect to login for now */}
        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
