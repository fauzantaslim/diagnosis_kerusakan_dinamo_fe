import React from 'react';
import { Link } from 'react-router-dom';

/**
 * @fileoverview Layout untuk halaman-halaman autentikasi (login & register).
 * Menyediakan tampilan split dua kolom: visual branding di kiri dan form di kanan.
 * @module layouts/AuthLayout
 */

/**
 * Komponen layout dua kolom untuk halaman autentikasi.
 *
 * Struktur layout:
 * - **Kolom kiri** — Panel visual branding dengan gambar dinamo, grid background,
 *   dan efek ambient glow. Disembunyikan pada layar mobile (min-h-[35vh]).
 * - **Kolom kanan** — Panel form dengan heading, subheading, konten children,
 *   divider "Atau", dan link footer ke halaman auth lainnya.
 *
 * @component
 * @param {object}          props               - Props komponen.
 * @param {string}          props.heading       - Judul utama halaman (contoh: "SELAMAT DATANG").
 * @param {string}          props.subheading    - Subjudul/deskripsi singkat di bawah heading.
 * @param {React.ReactNode} props.children      - Konten form atau elemen lain di area kanan.
 * @param {string}          props.footerText    - Teks deskripsi di bagian bawah form (sebelum link).
 * @param {string}          props.footerUrl     - URL tujuan link di bagian bawah form.
 * @param {string}          props.footerLinkText - Teks link di bagian bawah form.
 * @returns {JSX.Element} Halaman split dua kolom untuk autentikasi.
 *
 * @example
 * <AuthLayout
 *   heading="SELAMAT DATANG"
 *   subheading="Silahkan login untuk melanjutkan"
 *   footerText="Belum memiliki akun?"
 *   footerUrl="/register"
 *   footerLinkText="Daftar Disini"
 * >
 *   <LoginForm />
 * </AuthLayout>
 */
const AuthLayout = ({ heading, subheading, children, footerText, footerUrl, footerLinkText }) => {
  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row">
      {/* Left Side: Brand / Visual */}
      <div className="lg:w-1/2 relative min-h-[35vh] lg:min-h-screen overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 flex items-center justify-center">
        {/* Dark grid background */}
        <div className="absolute inset-0 bg-grid opacity-30"></div>

        {/* Ambient glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/5 blur-[100px] rounded-full pointer-events-none"></div>

        {/* Dinamo image (using a placeholder or assuming the image is copied to public/images) */}
        <img
          src="/images/dinamo.png"
          alt="Dinamo Industri"
          className="relative z-10 w-4/5 lg:w-3/4 max-w-xl object-contain drop-shadow-[0_0_40px_rgba(102,252,241,0.15)] opacity-90 hover:opacity-100 hover:drop-shadow-[0_0_60px_rgba(102,252,241,0.3)] transition-all duration-700"
        />
      </div>

      {/* Right Side: Form */}
      <div className="lg:w-1/2 flex items-center justify-center p-8 lg:p-16 relative">
        <div className="w-full max-w-md relative z-10">
          <div className="mb-10">
            <h2 className="text-3xl font-display font-bold text-slate-800 uppercase tracking-wide">
              {heading}
            </h2>
            <p className="mt-2 text-sm font-mono text-slate-500 uppercase tracking-wider">
              {subheading}
            </p>
            <div className="w-16 h-1 bg-blue-600 mt-4"></div>
          </div>

          {children}

          <div className="mt-12 flex items-center justify-center gap-4">
            <div className="h-px bg-slate-200 flex-grow"></div>
            <span className="font-mono text-xs text-slate-500 tracking-widest uppercase">Atau</span>
            <div className="h-px bg-slate-200 flex-grow"></div>
          </div>

          <p className="text-center mt-8 font-mono text-sm text-slate-600">
            {footerText}{' '}
            <Link
              to={footerUrl}
              className="text-blue-600 hover:text-blue-800 transition-colors border-b border-blue-600/30 hover:border-blue-800 pb-0.5"
            >
              {footerLinkText}
            </Link>
          </p>
        </div>

        {/* Corner accents for the form container */}
        <div className="absolute top-8 right-8 w-4 h-4 border-t-2 border-r-2 border-slate-200"></div>
        <div className="absolute bottom-8 right-8 w-4 h-4 border-b-2 border-r-2 border-slate-200"></div>
        <div className="absolute bottom-8 left-8 w-4 h-4 border-b-2 border-l-2 border-slate-200 hidden lg:block"></div>
      </div>
    </div>
  );
};

export default AuthLayout;
