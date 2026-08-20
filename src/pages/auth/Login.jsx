import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

/**
 * @fileoverview Halaman Login — form autentikasi untuk masuk ke sistem.
 * @module pages/auth/Login
 */

/**
 * Halaman Login dengan form username dan password.
 *
 * Alur kerja:
 * 1. User mengisi username dan password
 * 2. Form dikirim ke `POST /auth/login` (backend Flask)
 * 3. Jika berhasil: JWT token dan data user disimpan ke `localStorage`,
 *    kemudian user diarahkan ke `/dashboard` (atau `data.redirect`)
 * 4. Jika gagal: pesan error ditampilkan di banner merah
 *
 * Token yang disimpan:
 * - `localStorage['access_token']` — JWT token untuk otorisasi API
 * - `localStorage['current_user']` — objek data user (JSON string)
 *
 * @component
 * @returns {JSX.Element} Halaman login dalam {@link AuthLayout} dengan form autentikasi.
 *
 * @example
 * // Diakses melalui route /login
 * // Dijaga oleh AuthRoute (redirect ke /dashboard jika sudah login)
 */
const Login = () => {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch("http://localhost:5000/auth/login", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username,
          password: formData.password,
        }),
      });
      const data = await res.json();

      if (data.success) {
        // Save token to localStorage (or handle it however preferred)
        if (data.token) {
          localStorage.setItem('access_token', data.token);
          if (data.user) {
            localStorage.setItem('current_user', JSON.stringify(data.user));
          }
        }
        setIsLoading(false);
        navigate(data.redirect || '/dashboard');
      } else {
        setError(data.message || 'Login gagal.');
        setIsLoading(false);
      }
    } catch (err) {
      setError('Terjadi kesalahan jaringan. Coba lagi.');
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      heading="SELAMAT DATANG"
      subheading="Silahkan login untuk melanjutkan"
      footerText="Belum memiliki akun?"
      footerUrl="/register"
      footerLinkText="Daftar Disini"
    >
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Error Banner */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 font-mono text-xs p-3 tracking-wide">
            {error}
          </div>
        )}

        <Input
          name="username"
          label="Username"
          value={formData.username}
          onChange={handleChange}
        />
        <Input
          name="password"
          label="Password"
          type="password"
          value={formData.password}
          onChange={handleChange}
        />

        <Button type="submit" showSpinner={true} isLoading={isLoading}>
          {isLoading ? 'Memproses...' : 'Login'}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Login;
