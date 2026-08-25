import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../layouts/AppLayout';
import Button from '../../components/ui/Button';

/**
 * @fileoverview Halaman Dashboard — halaman utama setelah login.
 * Admin: sambutan + shortcut ke Dataset & Evaluasi Model (tanpa histori).
 * User biasa: sambutan + ringkasan histori identifikasi terbaru + tombol Identifikasi.
 * @module pages/app/Dashboard
 */

const Dashboard = () => {
  const [recentHistory, setRecentHistory] = useState([]);

  const currentUser = JSON.parse(
    localStorage.getItem('current_user') || '{"role":"user","nama_lengkap":"User"}'
  );
  const isAdmin = currentUser.role === 'admin';

  useEffect(() => {
    if (isAdmin) return; // Admin tidak punya history identifikasi
    const fetchRecentHistory = async () => {
      try {
        const token = localStorage.getItem('access_token');
        const res = await fetch('http://127.0.0.1:5000/api/history', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setRecentHistory(data);
        }
      } catch (error) {
        console.error('Error fetching recent history:', error);
      }
    };
    fetchRecentHistory();
  }, []);

  return (
    <AppLayout>
      {/* Welcome Section */}
      <section className="flex flex-col lg:flex-row items-center gap-12 mb-16 relative">
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-blue-700/5 blur-3xl rounded-full pointer-events-none"></div>

        <div className="w-full lg:w-1/2 z-10">
          <h1 className="text-4xl lg:text-6xl font-display font-bold text-slate-900 leading-tight mb-6">
            SELAMAT<br />DATANG
          </h1>
          <p className="font-mono text-sm text-slate-500 leading-relaxed mb-8 border-l-2 border-slate-200 pl-4">
            {isAdmin
              ? 'Panel administrasi sistem diagnosis kerusakan dinamo. Kelola dataset latih dan evaluasi performa model Random Forest.'
              : 'Sistem untuk mendiagnosis potensi kerusakan pada dinamo industri. Masukkan data spesifikasi, pengukuran kelistrikan, dan gejala fisik untuk mendapatkan hasil analisis prediksi.'}
          </p>
          {!isAdmin && (
            <div className="inline-block">
              <Link to="/identify">
                <Button type="button" className="!w-auto !py-3">
                  Mulai Identifikasi
                  <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform ml-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                  </svg>
                </Button>
              </Link>
            </div>
          )}
        </div>

        <div className="w-full lg:w-1/2 relative h-64 lg:h-96 flex items-center justify-center group">
          <img
            src="/images/dinamo.png"
            alt="Dinamo Industri"
            className="relative z-10 w-full max-h-[90%] object-contain group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      </section>

      {/* ── Admin: Shortcut Panel ─────────────────────────────────── */}
      {isAdmin && (
        <section className="relative z-10">
          <div className="flex items-center mb-6 border-b border-slate-200 pb-4 gap-3">
            <div className="w-1 h-7 bg-blue-600"></div>
            <h2 className="text-2xl font-display font-bold text-slate-800 uppercase tracking-wide">
              Panel Administrasi
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Dataset card */}
            <Link to="/dataset" className="group border border-slate-200 bg-slate-100/50 p-8 hover:border-blue-600/50 hover:bg-blue-50/30 transition-all">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 border border-blue-600/30 bg-blue-50 flex items-center justify-center shrink-0 group-hover:bg-blue-600 transition-colors">
                  <svg className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 10h18M3 14h18M3 6h18M3 18h18"/>
                  </svg>
                </div>
                <div>
                  <h3 className="font-display font-bold text-slate-800 uppercase tracking-wide mb-1">Dataset</h3>
                  <p className="font-mono text-xs text-slate-500 leading-relaxed">
                    Kelola data latih — tambah, edit, hapus, atau import data baru untuk model Random Forest.
                  </p>
                </div>
              </div>
              <div className="mt-6 font-mono text-xs text-blue-600 tracking-widest uppercase flex items-center gap-1 group-hover:gap-2 transition-all">
                Buka Dataset
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                </svg>
              </div>
            </Link>

            {/* Evaluasi card */}
            <Link to="/evaluation" className="group border border-slate-200 bg-slate-100/50 p-8 hover:border-blue-600/50 hover:bg-blue-50/30 transition-all">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 border border-blue-600/30 bg-blue-50 flex items-center justify-center shrink-0 group-hover:bg-blue-600 transition-colors">
                  <svg className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
                  </svg>
                </div>
                <div>
                  <h3 className="font-display font-bold text-slate-800 uppercase tracking-wide mb-1">Evaluasi Model</h3>
                  <p className="font-mono text-xs text-slate-500 leading-relaxed">
                    Jalankan GridSearch &amp; evaluasi performa model Random Forest dengan confusion matrix dan metrik akurasi.
                  </p>
                </div>
              </div>
              <div className="mt-6 font-mono text-xs text-blue-600 tracking-widest uppercase flex items-center gap-1 group-hover:gap-2 transition-all">
                Buka Evaluasi
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                </svg>
              </div>
            </Link>

          </div>
        </section>
      )}

      {/* ── User biasa: Histori Terbaru ──────────────────────────── */}
      {!isAdmin && (
        <section className="relative z-10">
          <div className="flex justify-between items-end mb-6 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-2xl font-display font-bold text-slate-800 uppercase tracking-wide">Histori Terbaru</h2>
            </div>
            <Link to="/history" className="font-mono text-xs text-blue-600 hover:text-blue-800 transition-colors tracking-widest uppercase flex items-center gap-1">
              Semua Data
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
              </svg>
            </Link>
          </div>

          <div className="overflow-x-auto border border-slate-200 bg-slate-100/50">
            <table className="w-full text-left font-mono text-sm">
              <thead className="bg-white/80 text-slate-600 text-xs tracking-widest uppercase">
                <tr>
                  <th className="p-4 border-b border-slate-200 font-bold">ID</th>
                  <th className="p-4 border-b border-slate-200 font-bold">Timestamp</th>
                  <th className="p-4 border-b border-slate-200 font-bold">Hasil Analisis</th>
                  <th className="p-4 border-b border-slate-200 font-bold text-right">Akurasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/50 text-slate-800">
                {recentHistory.length > 0 ? (
                  recentHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-white/30 transition-colors group">
                      <td className="p-4 text-slate-500">#{String(item.id).padStart(4, '0')}</td>
                      <td className="p-4 text-slate-600">{new Date(item.tanggal).toLocaleString()}</td>
                      <td className="p-4">
                        {item.diagnosis === 'Normal' || item.diagnosis === 'Motor Normal' ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-200 text-xs">
                            <span className="w-1 h-1 rounded-full bg-green-500"></span> Normal
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200 text-xs">
                            <span className="w-1 h-1 rounded-full bg-red-500 animate-pulse"></span> {item.diagnosis}
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right text-blue-600">{item.confidence_pct}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="p-4 text-center text-slate-500 py-8">
                      Belum ada log identifikasi. Mulai dengan menjalankan analisis baru.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AppLayout>
  );
};

export default Dashboard;
