import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

/**
 * @fileoverview Halaman Register — form pendaftaran akun baru untuk mengakses sistem.
 * @module pages/auth/Register
 */

/**
 * Halaman Register dengan form pendaftaran akun baru.
 *
 * Validasi client-side:
 * - Password minimal 8 karakter
 * - Password dan konfirmasi password harus identik
 *
 * Alur kerja:
 * 1. User mengisi nama lengkap, username, password, dan konfirmasi password
 * 2. Validasi dilakukan di sisi klien sebelum request ke server
 * 3. Form dikirim ke `POST /auth/register` (backend Flask)
 * 4. Jika berhasil: pesan sukses ditampilkan, lalu redirect ke `/login` (delay 800ms)
 * 5. Jika gagal: pesan error ditampilkan di banner merah
 *
 * @component
 * @returns {JSX.Element} Halaman registrasi dalam {@link AuthLayout} dengan form pendaftaran.
 *
 * @example
 * // Diakses melalui route /register
 * // Dijaga oleh AuthRoute (redirect ke /dashboard jika sudah login)
 */
const Register = () => {
  const [formData, setFormData] = useState({
    nama_lengkap: '',
    username: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    if (formData.password.length < 8) {
      setError('Password minimal 8 karakter.');
      setIsLoading(false);
      return;
    }
    
    if (formData.password !== formData.confirm_password) {
      setError('Password dan Konfirmasi Password tidak cocok.');
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/auth/register", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_lengkap: formData.nama_lengkap,
          username: formData.username,
          password: formData.password,
          confirm_password: formData.confirm_password,
        }),
      });
      const data = await res.json();

      if (data.success) {
        setSuccess(data.message || 'Pendaftaran berhasil! Mengalihkan...');
        setTimeout(() => {
          setIsLoading(false);
          navigate(data.redirect || '/login');
        }, 800);
      } else {
        setError(data.message || 'Gagal mendaftar.');
        setIsLoading(false);
      }
    } catch (err) {
      setError('Terjadi kesalahan jaringan. Coba lagi.');
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      heading="Pendaftaran"
      subheading="Isi data berikut untuk mulai menggunakan"
      footerText="Sudah memiliki akun?"
      footerUrl="/login"
      footerLinkText="Login Disini"
    >
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Error/Success Banner */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 font-mono text-xs p-3 tracking-wide">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-600 font-mono text-xs p-3 tracking-wide">
            {success}
          </div>
        )}

        <Input
          name="nama_lengkap"
          label="Nama Lengkap"
          value={formData.nama_lengkap}
          onChange={handleChange}
        />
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
        <Input
          name="confirm_password"
          label="Konfirmasi Password"
          type="password"
          value={formData.confirm_password}
          onChange={handleChange}
        />

        <Button type="submit" showSpinner={true} isLoading={isLoading}>
          {isLoading ? 'Mendaftarkan...' : 'Daftar'}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Register;
