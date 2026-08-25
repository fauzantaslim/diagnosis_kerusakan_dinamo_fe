import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../layouts/AppLayout';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

/**
 * @fileoverview Halaman Riwayat Identifikasi — menampilkan semua log identifikasi
 * yang pernah dilakukan dengan fitur filter tanggal, paginasi, dan detail modal.
 * @module pages/app/History
 */

/**
 * @typedef {object} HistoryListItem
 * @property {number} id             - ID unik riwayat.
 * @property {string} tanggal        - Timestamp identifikasi (ISO string).
 * @property {string} diagnosis      - Hasil diagnosis.
 * @property {string} confidence_pct - Persentase confidence model.
 */

/**
 * @typedef {object} HistoryDetail
 * @property {number}   id                    - ID unik riwayat.
 * @property {string}   tanggal               - Timestamp identifikasi.
 * @property {string}   diagnosis             - Hasil diagnosis.
 * @property {string}   confidence_pct        - Confidence score.
 * @property {number|null} daya               - Daya motor dalam HP.
 * @property {number|null} jumlah_pole        - Jumlah pole motor.
 * @property {number|null} kecepatan_putaran_rpm - Kecepatan putaran dalam RPM.
 * @property {string[]} gejala_aktif          - Daftar nama gejala yang teridentifikasi.
 */

/**
 * Halaman Riwayat Identifikasi dengan tabel data, filter, paginasi, dan detail modal.
 *
 * Fitur-fitur halaman:
 * - **Filter tanggal** (start date & end date) untuk menyaring riwayat
 * - **Tabel paginasi** dengan opsi jumlah item per halaman (8, 15, 20, 50)
 * - **Modal detail** yang menampilkan informasi lengkap per sesi identifikasi
 * - **Hapus riwayat** dengan konfirmasi
 * - Badge warna diagnosis: hijau untuk "Motor Normal", merah untuk kerusakan
 *
 * Endpoint API:
 * - `GET  http://127.0.0.1:5000/history/api` — daftar riwayat (dengan paginasi & filter)
 * - `GET  http://127.0.0.1:5000/history/api/:id` — detail satu riwayat
 * - `DELETE http://127.0.0.1:5000/history/api/:id` — hapus riwayat
 *
 * @component
 * @returns {JSX.Element} Halaman riwayat dengan tabel, filter, paginasi, dan modal detail.
 */
const History = () => {
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filter, setFilter] = useState({ start_date: '', end_date: '' });
  const [pagination, setPagination] = useState({ page: 1, perPage: 8, total: 0, totalPages: 1 });
  const [selectedDetail, setSelectedDetail] = useState(null); // Modal state

  // Role check
  const currentUser = JSON.parse(localStorage.getItem('current_user') || '{"role":"user"}');
  const isAdmin = currentUser.role === 'admin';

  const fetchHistory = async (page = 1, perPage = 8) => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      let url = `http://127.0.0.1:5000/history/api?page=${page}&per_page=${perPage}`;
      if (filter.start_date) url += `&start_date=${filter.start_date}`;
      if (filter.end_date) url += `&end_date=${filter.end_date}`;
      
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (json.success) {
        setHistory(json.data.items);
        setPagination({
          page: json.data.page,
          perPage,
          total: json.data.total,
          totalPages: json.data.pages === 0 ? 1 : json.data.pages
        });
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory(1, pagination.perPage);
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilter(prev => ({ ...prev, [name]: value }));
  };

  const applyFilter = () => {
    fetchHistory(1, pagination.perPage);
  };

  const resetFilter = () => {
    setFilter({ start_date: '', end_date: '' });
    fetchHistory(1, pagination.perPage);
  };

  const changePage = (delta) => {
    const newPage = pagination.page + delta;
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      fetchHistory(newPage, pagination.perPage);
    }
  };

  const deleteRecord = async (id) => {
    if (window.confirm('Hapus riwayat ini?')) {
      try {
        const token = localStorage.getItem('access_token');
        const res = await fetch(`http://127.0.0.1:5000/history/api/${id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const json = await res.json();
        if (json.success) {
          fetchHistory(pagination.page, pagination.perPage);
        } else {
          alert(json.message);
        }
      } catch (err) {
        alert('Gagal menghapus');
      }
    }
  };

  const handleShowDetail = async (item) => {
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`http://127.0.0.1:5000/history/api/${item.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (json.success) {
        setSelectedDetail(json.data);
      } else {
        alert(json.message);
      }
    } catch (err) {
      console.error(err);
      alert('Gagal memuat detail');
    }
  };

  const DetailModal = () => {
    if (!selectedDetail) return null;
    const d = selectedDetail;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-50/90 backdrop-blur-sm" onClick={() => setSelectedDetail(null)}>
        <div className="w-full max-w-2xl border border-blue-600/30 bg-slate-50 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between p-6 border-b border-slate-200">
            <h3 className="font-display font-bold text-lg text-slate-800 uppercase tracking-wide">Detail Identifikasi</h3>
            <button onClick={() => setSelectedDetail(null)} className="text-slate-400 hover:text-blue-600 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>
          
          <div className="p-6 space-y-6">
            {/* Result */}
            <div className="border border-blue-600/20 bg-blue-600/5 p-4">
              <p className="font-mono text-[10px] text-slate-500 tracking-widest uppercase mb-1">Hasil Identifikasi</p>
              <p className={`font-display text-xl font-bold ${d.diagnosis === 'Motor Normal' ? 'text-green-600' : 'text-blue-600'} uppercase`}>{d.diagnosis}</p>
              <p className="font-mono text-sm text-slate-500 mt-1">Confidence: <span className="text-blue-600 font-bold">{d.confidence_pct}</span></p>
              <p className="font-mono text-xs text-slate-400 mt-1">{new Date(d.tanggal).toLocaleString()}</p>
            </div>

            {/* Spesifikasi */}
            <div>
              <h4 className="font-mono text-[10px] text-slate-500 tracking-widest uppercase mb-3">Spesifikasi Mesin</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white/50 p-3">
                    <p className="font-mono text-[10px] text-slate-400 tracking-widest uppercase mb-0.5">Daya</p>
                    <p className="font-mono text-sm text-slate-800">{d.daya ? d.daya + ' HP' : '—'}</p>
                </div>
                <div className="bg-white/50 p-3">
                    <p className="font-mono text-[10px] text-slate-400 tracking-widest uppercase mb-0.5">Jumlah Pole</p>
                    <p className="font-mono text-sm text-slate-800">{d.jumlah_pole ?? '—'}</p>
                </div>
              </div>
            </div>

            {/* Pengukuran */}
            <div>
              <h4 className="font-mono text-[10px] text-slate-500 tracking-widest uppercase mb-3">Data Pengukuran</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white/50 p-3">
                    <p className="font-mono text-[10px] text-slate-400 tracking-widest uppercase mb-0.5">Putaran</p>
                    <p className="font-mono text-sm text-slate-800">{d.kecepatan_putaran_rpm ? d.kecepatan_putaran_rpm + ' RPM' : '—'}</p>
                </div>
              </div>
            </div>

            {/* Gejala Aktif */}
            <div>
              <h4 className="font-mono text-[10px] text-slate-500 tracking-widest uppercase mb-3">Gejala Teridentifikasi</h4>
              {d.gejala_aktif && d.gejala_aktif.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {d.gejala_aktif.map((g, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 border border-red-200 bg-red-100 text-red-700 font-mono text-[10px] tracking-wide">
                        <span className="w-1 h-1 rounded-full bg-red-500"></span> {g}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="font-mono text-xs text-slate-400">Tidak ada gejala teridentifikasi</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AppLayout>
      {/* Header */}
      <section className="mb-10 relative">
        <div className="absolute -top-10 -left-10 w-48 h-48 bg-blue-700/5 blur-3xl rounded-full pointer-events-none"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-1 h-8 bg-blue-600"></div>
              <h1 className="text-3xl lg:text-4xl font-display font-bold text-slate-800 uppercase tracking-wide">
                Riwayat Identifikasi
              </h1>
            </div>
            <p className="font-mono text-sm text-slate-500 ml-4 border-l border-slate-200 pl-4">
              Semua hasil identifikasi yang pernah dilakukan.
            </p>
          </div>
          <Link to="/identify" className="flex items-center justify-center md:justify-start gap-2 font-mono text-xs px-5 py-3 md:py-2.5 bg-blue-600 text-white font-bold uppercase tracking-widest hover:bg-white hover:text-blue-600 transition-colors w-full md:w-auto">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M12 4v16m8-8H4"></path>
            </svg>
            Identifikasi Baru
          </Link>
        </div>
      </section>

      {/* Filter Tanggal */}
      <div className="mb-6 flex flex-col md:flex-row items-end gap-4 border border-slate-200 bg-slate-100/50 p-4">
        <div className="w-full md:w-auto md:min-w-[200px]">
          <Input name="start_date" label="Dari Tanggal" type="date" required={false} value={filter.start_date} onChange={handleFilterChange} />
        </div>
        <div className="w-full md:w-auto md:min-w-[200px]">
          <Input name="end_date" label="Sampai Tanggal" type="date" required={false} value={filter.end_date} onChange={handleFilterChange} />
        </div>
        <div className="flex gap-4 w-full md:w-auto mt-2 md:mt-0">
          <div className="flex-1 md:flex-none w-full md:w-32">
            <Button type="button" onClick={applyFilter} className="border !border-blue-600/50 !py-2 !px-4 !text-xs">
              Terapkan
            </Button>
          </div>
          <div className="flex-1 md:flex-none w-full md:w-32">
            <Button type="button" onClick={resetFilter} className="border !bg-white !text-slate-600 !border-slate-400 hover:!border-slate-800 hover:!bg-slate-50 !py-2 !px-4 !text-xs">
              Reset
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="border border-slate-200 bg-slate-100/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-sm">
            <thead className="bg-white/80 text-slate-600 text-xs tracking-widest uppercase">
              <tr>
                <th className="p-4 border-b border-slate-200 font-bold">ID</th>
                <th className="p-4 border-b border-slate-200 font-bold">Timestamp</th>
                <th className="p-4 border-b border-slate-200 font-bold">Hasil Identifikasi</th>
                <th className="p-4 border-b border-slate-200 font-bold text-center">Confidence</th>
                <th className="p-4 border-b border-slate-200 font-bold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50 text-slate-800">
              {!isLoading && history.map(item => (
                <tr key={item.id} className="hover:bg-white/30 transition-colors group">
                  <td className="p-4 text-slate-500">#{String(item.id).padStart(4, '0')}</td>
                  <td className="p-4 text-slate-600 whitespace-nowrap">{new Date(item.tanggal).toLocaleString()}</td>
                  <td className="p-4">
                    {item.diagnosis === 'Motor Normal' ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-200 text-xs">
                          <span className="w-1 h-1 rounded-full bg-green-500"></span> {item.diagnosis}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200 text-xs">
                          <span className="w-1 h-1 rounded-full bg-red-500 animate-pulse"></span> {item.diagnosis}
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-center text-blue-600 font-bold">{item.confidence_pct}</td>
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                        <button onClick={() => handleShowDetail(item)} className="font-mono text-[10px] px-2 py-1 border border-slate-300 text-slate-500 hover:border-blue-600/50 hover:text-blue-600 transition-colors uppercase tracking-widest">
                            Detail
                        </button>
                        {isAdmin && (
                          <button onClick={() => deleteRecord(item.id)} className="font-mono text-[10px] px-2 py-1 border border-slate-300 text-slate-500 hover:border-red-500/50 hover:text-red-600 transition-colors uppercase tracking-widest">
                              Hapus
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Empty state */}
        {!isLoading && history.length === 0 && (
          <div className="py-20 flex flex-col items-center justify-center text-center">
            <svg className="w-12 h-12 text-slate-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
            </svg>
            <p className="font-mono text-xs text-slate-400 tracking-widest uppercase">Belum ada riwayat identifikasi</p>
            <Link to="/identify" className="mt-4 font-mono text-xs text-blue-600 hover:text-blue-800 transition-colors tracking-widest uppercase">
                Mulai Identifikasi →
            </Link>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="py-16 flex items-center justify-center gap-3">
            <svg className="animate-spin w-5 h-5 text-blue-600/50" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
            </svg>
            <span className="font-mono text-xs text-slate-400 tracking-widest">Memuat data...</span>
          </div>
        )}
      </div>

      {/* Pagination */}
      {!isLoading && history.length > 0 && (
        <div className="mt-6 flex flex-col md:flex-row items-center justify-between text-sm text-slate-600 border-t border-b border-slate-200 py-3 font-sans bg-white/50 px-4">
          <div className="flex items-center gap-3">
            <span>Tampilkan</span>
            <select 
              value={pagination.perPage} 
              onChange={(e) => fetchHistory(1, parseInt(e.target.value))}
              className="border border-slate-300 rounded px-2 py-1 text-sm bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
            >
                <option value="8">8</option>
                <option value="15">15</option>
                <option value="20">20</option>
                <option value="50">50</option>
            </select>
            <span>Item</span>
            <div className="w-px h-4 bg-slate-300 mx-2"></div>
            <span>dari total <span className="font-bold text-slate-800">{pagination.total}</span></span>
          </div>

          <div className="flex items-center gap-3 mt-4 md:mt-0">
            <span>Halaman</span>
            <select 
              value={pagination.page} 
              onChange={(e) => fetchHistory(parseInt(e.target.value), pagination.perPage)}
              className="border border-slate-300 rounded px-2 py-1 text-sm bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <span>dari <span className="font-bold text-slate-800">{pagination.totalPages}</span></span>
            <div className="w-px h-4 bg-slate-300 mx-2"></div>
            <div className="flex gap-2">
                <button disabled={pagination.page <= 1} onClick={() => changePage(-1)} className="p-1 text-slate-400 hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"></path></svg>
                </button>
                <button disabled={pagination.page >= pagination.totalPages} onClick={() => changePage(1)} className="p-1 text-slate-400 hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"></path></svg>
                </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      <DetailModal />

    </AppLayout>
  );
};

export default History;
