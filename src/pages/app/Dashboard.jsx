import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../layouts/AppLayout';
import Button from '../../components/ui/Button';

/**
 * @fileoverview Halaman Dashboard — halaman utama setelah login.
 * Menampilkan pesan sambutan dan ringkasan histori identifikasi terbaru.
 * @module pages/app/Dashboard
 */

/**
 * @typedef {object} HistoryItem
 * @property {number} id              - ID unik riwayat identifikasi.
 * @property {string} tanggal         - Timestamp identifikasi (ISO string).
 * @property {string} diagnosis       - Hasil diagnosis (contoh: "Motor Normal", "Kerusakan Bearing").
 * @property {string} confidence_pct  - Persentase confidence model (contoh: "92.50%").
 */

/**
 * Halaman Dashboard yang menampilkan sambutan dan histori identifikasi terbaru.
 *
 * Mengambil data histori dari API `GET /api/history` (endpoint backend Flask)
 * menggunakan JWT token dari `localStorage['access_token']`.
 * Data ditampilkan dalam tabel dengan status diagnosis berwarna:
 * - Hijau untuk "Normal" / "Motor Normal"
 * - Merah untuk kondisi kerusakan lainnya
 *
 * @component
 * @returns {JSX.Element} Halaman dashboard dengan welcome section dan tabel histori terbaru.
 */
const Dashboard = () => {
  const [recentHistory, setRecentHistory] = useState([]);

  useEffect(() => {
    const fetchRecentHistory = async () => {
      try {
        const token = localStorage.getItem('access_token');
        const res = await fetch('http://127.0.0.1:5000/api/history', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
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
        {/* Decorative bg element */}
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-blue-700/5 blur-3xl rounded-full pointer-events-none"></div>

        <div className="w-full lg:w-1/2 z-10">
          <h1 className="text-4xl lg:text-6xl font-display font-bold text-slate-900 leading-tight mb-6">
            SELAMAT<br />DATANG
          </h1>
          <p className="font-mono text-sm text-slate-500 leading-relaxed mb-8 border-l-2 border-slate-200 pl-4">
            Sistem untuk mendiagnosis potensi kerusakan pada dinamo industri. Masukkan data spesifikasi, pengukuran kelistrikan, dan gejala fisik untuk mendapatkan hasil analisis prediksi.
          </p>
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
        </div>

        <div className="w-full lg:w-1/2 relative h-64 lg:h-96 flex items-center justify-center group">
          {/* Image */}
          <img
            src="/images/dinamo.png"
            alt="Dinamo Industri"
            className="relative z-10 w-full max-h-[90%] object-contain group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      </section>

      {/* History Section */}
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
    </AppLayout>
  );
};

export default Dashboard;
