import React, { useState, useEffect, useRef } from 'react';
import AppLayout from '../../layouts/AppLayout';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

/**
 * @fileoverview Halaman manajemen Dataset — CRUD data latih untuk model Random Forest.
 * Mendukung operasi tambah, edit, hapus, lihat detail, dan import dari file Excel/CSV.
 * @module pages/app/Dataset
 */

/**
 * @typedef {object} DatasetRow
 * @property {number}  id                                - ID unik data.
 * @property {string}  label                             - Kelas/label kerusakan.
 * @property {number|string} [daya]                      - Daya motor dalam HP (opsional).
 * @property {number|string} [jumlah_pole]               - Jumlah pole motor (opsional).
 * @property {0|1} suara_bising_abnormal                 - Fitur gejala (0 = tidak, 1 = ya).
 * @property {0|1} bau_hangus                            - Fitur gejala.
 * @property {0|1} indikasi_overheating                  - Fitur gejala.
 * @property {0|1} putaran_poros_seret                   - Fitur gejala.
 * @property {0|1} getaran_berlebih                      - Fitur gejala.
 * @property {0|1} terminal_overheating                  - Fitur gejala.
 * @property {0|1} kipas_pendingin_rusak                 - Fitur gejala.
 * @property {0|1} cooling_duct_tersumbat                - Fitur gejala.
 * @property {0|1} resistansi_isolasi_tidak_seimbang     - Fitur gejala.
 * @property {0|1} resistansi_winding_tidak_seimbang     - Fitur gejala.
 * @property {0|1} arus_antar_fasa_tidak_seimbang        - Fitur gejala.
 */

/**
 * @typedef {object} PaginationState
 * @property {number} page       - Halaman aktif saat ini (dimulai dari 1).
 * @property {number} perPage    - Jumlah item per halaman.
 * @property {number} total      - Total item di database.
 * @property {number} totalPages - Total halaman yang tersedia.
 */

/**
 * @typedef {object} ImportResult
 * @property {boolean} success    - Status keberhasilan import.
 * @property {string}  message    - Pesan hasil import.
 * @property {number}  [imported] - Jumlah baris yang berhasil diimport.
 * @property {number}  [skipped]  - Jumlah baris yang dilewati.
 * @property {Array<{row: number, reason: string}>} [errors] - Detail error per baris.
 */

const API = 'http://127.0.0.1:5000/api/dataset';

const FEATURE_LABELS = [
  { key: 'suara_bising_abnormal',             label: 'Suara Bising Abnormal' },
  { key: 'bau_hangus',                        label: 'Bau Hangus' },
  { key: 'indikasi_overheating',              label: 'Indikasi Overheating' },
  { key: 'putaran_poros_seret',               label: 'Putaran Poros Seret' },
  { key: 'getaran_berlebih',                  label: 'Getaran Berlebih' },
  { key: 'terminal_overheating',              label: 'Terminal Overheating' },
  { key: 'kipas_pendingin_rusak',             label: 'Kipas Pendingin Rusak' },
  { key: 'cooling_duct_tersumbat',            label: 'Cooling Duct Tersumbat' },
  { key: 'resistansi_isolasi_tidak_seimbang', label: 'Resistansi Isolasi Tidak Seimbang' },
  { key: 'resistansi_winding_tidak_seimbang', label: 'Resistansi Winding Tidak Seimbang' },
  { key: 'arus_antar_fasa_tidak_seimbang',    label: 'Arus Antar Fasa Tidak Seimbang' },
];

const emptyForm = () => ({
  daya: '',
  jumlah_pole: '',
  suara_bising_abnormal: 0,
  bau_hangus: 0,
  indikasi_overheating: 0,
  putaran_poros_seret: 0,
  getaran_berlebih: 0,
  terminal_overheating: 0,
  kipas_pendingin_rusak: 0,
  cooling_duct_tersumbat: 0,
  resistansi_isolasi_tidak_seimbang: 0,
  resistansi_winding_tidak_seimbang: 0,
  arus_antar_fasa_tidak_seimbang: 0,
  label: '',
});

/**
 * Halaman manajemen Dataset untuk data latih model Random Forest.
 *
 * Fitur-fitur halaman:
 * - **Tabel paginasi** dengan data latih dan fitur gejala dalam format badge
 * - **Pencarian** berdasarkan label/kelas kerusakan
 * - **Modal Create/Edit** dengan form lengkap fitur gejala (checkbox) dan spesifikasi
 * - **Modal View** untuk melihat detail data tanpa mengedit
 * - **Modal Import** untuk mengunggah file `.xlsx` atau `.csv`
 *
 * Semua operasi menggunakan JWT token dari `localStorage['access_token']`.
 * Base URL API: `http://127.0.0.1:5000/api/dataset`
 *
 * @component
 * @returns {JSX.Element} Halaman manajemen dataset dengan tabel, pencarian, dan modal CRUD.
 */
const Dataset = () => {
  const [data, setData]         = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch]     = useState('');
  const [splitFilter, setSplitFilter] = useState('');
  const [pagination, setPagination] = useState({ page: 1, perPage: 15, total: 0, totalPages: 1 });

  // Role check
  const currentUser = JSON.parse(localStorage.getItem('current_user') || '{"role":"user"}');
  const isAdmin = currentUser.role === 'admin';
  const [modalMode, setModalMode]   = useState(null); // 'create' | 'edit' | 'view'
  const [formData, setFormData]     = useState(emptyForm());
  const [editId, setEditId]         = useState(null);
  const [formError, setFormError]   = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // Import modal
  const [showImport, setShowImport] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [importLoading, setImportLoading] = useState(false);
  const fileInputRef = useRef(null);

  // Split info state
  const [splitInfo, setSplitInfo] = useState(null);

  // ─── Fetch split info ────────────────────────────────────────────────── //
  const fetchSplitInfo = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const res  = await fetch(`${API}/split-info`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) setSplitInfo(json);
    } catch (err) {
      console.error('Gagal fetch split info:', err);
    }
  };

  // ─── Fetch ──────────────────────────────────────────────────────────── //
  const fetchData = async (page = 1, perPage = 15, s = search, split = splitFilter) => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      const url = `${API}?page=${page}&per_page=${perPage}${s ? `&search=${encodeURIComponent(s)}` : ''}${split ? `&split=${split}` : ''}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
        setPagination({
          page: json.pagination.page,
          perPage,
          total: json.pagination.total,
          totalPages: json.pagination.pages === 0 ? 1 : json.pagination.pages,
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); fetchSplitInfo(); }, []);

  const changePage = (delta) => {
    const p = pagination.page + delta;
    if (p >= 1 && p <= pagination.totalPages) fetchData(p, pagination.perPage, search, splitFilter);
  };

  // ─── Form helpers ────────────────────────────────────────────────────── //
  const openCreate = () => {
    setFormData(emptyForm());
    setEditId(null);
    setFormError('');
    setModalMode('create');
  };

  const openEdit = (row) => {
    setFormData({
      daya: row.daya ?? '',
      jumlah_pole: row.jumlah_pole ?? '',
      ...FEATURE_LABELS.reduce((acc, f) => { acc[f.key] = row[f.key] ?? 0; return acc; }, {}),
      label: row.label ?? '',
    });
    setEditId(row.id);
    setFormError('');
    setModalMode('edit');
  };

  const openView = (row) => {
    setFormData(row);
    setModalMode('view');
  };

  const closeModal = () => { setModalMode(null); setFormError(''); };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? (checked ? 1 : 0) : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.jumlah_pole !== "") {
      const pole = parseInt(formData.jumlah_pole, 10);
      if (isNaN(pole) || pole < 2 || pole > 8 || pole % 2 !== 0) {
        setFormError("Jumlah Pole harus antara 2 hingga 8 dan bernilai genap.");
        return;
      }
    }

    setFormLoading(true);
    setFormError('');
    try {
      const token = localStorage.getItem('access_token');
      const isEdit = modalMode === 'edit';
      const url    = isEdit ? `${API}/${editId}` : API;
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const json = await res.json();
      if (json.success) {
        closeModal();
        fetchData(pagination.page, pagination.perPage, search, splitFilter);
      } else {
        setFormError(json.message || 'Terjadi kesalahan.');
      }
    } catch (err) {
      setFormError('Gagal terhubung ke server.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus data ini?')) return;
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`${API}/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) fetchData(pagination.page, pagination.perPage, search, splitFilter);
      else alert(json.message);
    } catch {
      alert('Gagal menghapus.');
    }
  };

  // ─── Import ──────────────────────────────────────────────────────────── //
  const handleImport = async () => {
    if (!importFile) return;
    setImportLoading(true);
    setImportResult(null);
    try {
      const token = localStorage.getItem('access_token');
      const fd = new FormData();
      fd.append('file', importFile);
      const res = await fetch(`${API}/import`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const json = await res.json();
      setImportResult(json);
      if (json.success) fetchData(1, pagination.perPage, search, splitFilter);
    } catch {
      setImportResult({ success: false, message: 'Gagal terhubung ke server.' });
    } finally {
      setImportLoading(false);
    }
  };

  const closeImport = () => {
    setShowImport(false);
    setImportFile(null);
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ─── Render helpers ──────────────────────────────────────────────────── //
  const Badge = ({ value }) => (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-mono tracking-widest border ${value ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-400'}`}>
      {value ? 'YA' : 'TIDAK'}
    </span>
  );

  // ─── JSX ─────────────────────────────────────────────────────────────── //
  return (
    <AppLayout>

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <section className="mb-10 relative">
        <div className="absolute -top-10 -left-10 w-48 h-48 bg-blue-700/5 blur-3xl rounded-full pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-1 h-8 bg-blue-600" />
              <h1 className="text-3xl lg:text-4xl font-display font-bold text-slate-800 uppercase tracking-wide">
                Manajemen Dataset
              </h1>
            </div>
            <p className="font-mono text-sm text-slate-500 ml-4 border-l border-slate-200 pl-4">
              Kelola data latih untuk model Random Forest.
            </p>
            {!isAdmin && (
              <p className="font-mono text-xs text-amber-600 ml-4 pl-4 mt-1">
                Mode baca — hubungi admin untuk menambah atau mengubah data.
              </p>
            )}
          </div>
          {isAdmin && (
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowImport(true)}
                className="flex items-center justify-center gap-2 font-mono text-xs px-5 py-2.5 border border-blue-600 text-blue-600 font-bold uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M8 12l4 4 4-4M12 4v12"/></svg>
                Import File
              </button>
              <button
                onClick={openCreate}
                className="flex items-center justify-center gap-2 font-mono text-xs px-5 py-2.5 bg-blue-600 text-white font-bold uppercase tracking-widest hover:bg-white hover:text-blue-600 transition-colors border border-blue-600"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
                Tambah Data
              </button>
            </div>
          )}
        </div>
      </section>


      {/* ── Split Info Cards ─────────────────────────────────────────────── */}
      {splitInfo && (
        <section className="mb-6">
          <div className="grid grid-cols-3 gap-3 mb-3">
            {/* Total */}
            <div className="border border-slate-200 bg-white p-4 flex flex-col gap-1 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-slate-400" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-slate-400 pl-3">Total Data</span>
              <span className="font-display text-3xl font-bold text-slate-800 pl-3">{splitInfo.n_total}</span>
              <span className="font-mono text-[10px] text-slate-400 pl-3">rekord</span>
            </div>
            {/* Training */}
            <div className="border border-blue-200 bg-blue-50 p-4 flex flex-col gap-1 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-blue-600" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-blue-500 pl-3">Training (80%)</span>
              <span className="font-display text-3xl font-bold text-blue-700 pl-3">{splitInfo.n_train}</span>
              <span className="font-mono text-[10px] text-blue-400 pl-3">{splitInfo.train_pct}% dari total</span>
            </div>
            {/* Testing */}
            <div className="border border-emerald-200 bg-emerald-50 p-4 flex flex-col gap-1 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-600 pl-3">Testing (20%)</span>
              <span className="font-display text-3xl font-bold text-emerald-700 pl-3">{splitInfo.n_test}</span>
              <span className="font-mono text-[10px] text-emerald-500 pl-3">{splitInfo.test_pct}% dari total</span>
            </div>
          </div>

          {/* Distribusi kelas */}
          <div className="border border-slate-200 bg-white p-4">
            <p className="font-mono text-[10px] uppercase tracking-widest text-slate-400 mb-3">Distribusi Kelas (Training)</p>
            <div className="flex flex-col gap-1.5">
              {splitInfo.classes.map((cls) => {
                const count = splitInfo.class_dist_train[cls] ?? 0;
                const pct   = splitInfo.n_train > 0 ? Math.round((count / splitInfo.n_train) * 100) : 0;
                return (
                  <div key={cls} className="flex items-center gap-3">
                    <span className="font-mono text-[10px] text-slate-600 w-52 truncate shrink-0">{cls}</span>
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 w-14 text-right shrink-0">
                      {count} <span className="text-slate-300">({pct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── Search bar ──────────────────────────────────────────────────── */}
      <div className="mb-6 flex flex-col md:flex-row items-end gap-4 border border-slate-200 bg-slate-100/50 p-4">
        <div className="w-full md:w-48">
          <label className="block text-[10px] font-mono tracking-widest uppercase text-slate-500 mb-1.5 ml-1">
            Filter Data
          </label>
          <select
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 bg-white text-slate-700 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all rounded-none"
            value={splitFilter}
            onChange={(e) => {
              setSplitFilter(e.target.value);
              fetchData(1, pagination.perPage, search, e.target.value);
            }}
          >
            <option value="">Semua Data</option>
            <option value="train">Data Training (80%)</option>
            <option value="test">Data Testing (20%)</option>
          </select>
        </div>
        <div className="flex-1">
          <Input
            name="search"
            label="Cari berdasarkan Label"
            type="text"
            required={false}
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchData(1, pagination.perPage, search, splitFilter)}
          />
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <div className="flex-1 md:flex-none md:w-32">
            <Button type="button" onClick={() => fetchData(1, pagination.perPage, search, splitFilter)} className="border !border-blue-600/50 !py-2 !px-4 !text-xs">
              Cari
            </Button>
          </div>
          <div className="flex-1 md:flex-none md:w-32">
            <Button type="button" onClick={() => { setSearch(''); setSplitFilter(''); fetchData(1, pagination.perPage, '', ''); }} className="border !bg-white !text-slate-600 !border-slate-400 hover:!border-slate-800 !py-2 !px-4 !text-xs">
              Reset
            </Button>
          </div>
        </div>
      </div>

      {/* ── Table ───────────────────────────────────────────────────────── */}
      <div className="border border-slate-200 bg-slate-100/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-white/80 text-slate-600 tracking-widest uppercase">
              <tr>
                <th className="p-3 border-b border-slate-200 font-bold">ID</th>
                <th className="p-3 border-b border-slate-200 font-bold">Label</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">Bising</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">Bau Hangus</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">Overheat</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">Poros Seret</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">Getaran</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">Term. Panas</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">Kipas Rusak</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">Duct Sumbat</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">R. Isolasi</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">R. Winding</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">Arus Tidak Seimbang</th>
                <th className="p-3 border-b border-slate-200 font-bold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50 text-slate-800">
              {!isLoading && data.map(row => (
                <tr key={row.id} className="hover:bg-white/40 transition-colors group">
                  <td className="p-3 text-slate-500">#{String(row.id).padStart(4, '0')}</td>
                  <td className="p-3 font-bold text-slate-700 whitespace-nowrap">{row.label}</td>
                  {FEATURE_LABELS.map(f => (
                    <td key={f.key} className="p-3 text-center"><Badge value={row[f.key]} /></td>
                  ))}
                  <td className="p-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => openView(row)} className="font-mono text-[10px] px-2 py-1 border border-slate-300 text-slate-500 hover:border-blue-600/50 hover:text-blue-600 transition-colors uppercase tracking-widest">
                        Lihat
                      </button>
                      {isAdmin && (
                        <>
                          <button onClick={() => openEdit(row)} className="font-mono text-[10px] px-2 py-1 border border-slate-300 text-slate-500 hover:border-yellow-500/50 hover:text-yellow-600 transition-colors uppercase tracking-widest">
                            Edit
                          </button>
                          <button onClick={() => handleDelete(row.id)} className="font-mono text-[10px] px-2 py-1 border border-slate-300 text-slate-500 hover:border-red-500/50 hover:text-red-600 transition-colors uppercase tracking-widest">
                            Hapus
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Empty state */}
        {!isLoading && data.length === 0 && (
          <div className="py-20 flex flex-col items-center justify-center text-center">
            <svg className="w-12 h-12 text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 7h16M4 12h16M4 17h7"/>
            </svg>
            <p className="font-mono text-xs text-slate-400 tracking-widest uppercase">Belum ada data</p>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="py-16 flex items-center justify-center gap-3">
            <svg className="animate-spin w-5 h-5 text-blue-600/50" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
            </svg>
            <span className="font-mono text-xs text-slate-400 tracking-widest">Memuat data...</span>
          </div>
        )}
      </div>

      {/* ── Pagination ──────────────────────────────────────────────────── */}
      {!isLoading && data.length > 0 && (
        <div className="mt-6 flex flex-col md:flex-row items-center justify-between text-sm text-slate-600 border-t border-b border-slate-200 py-3 font-sans bg-white/50 px-4">
          <div className="flex items-center gap-3">
            <span>Tampilkan</span>
            <select value={pagination.perPage} onChange={e => fetchData(1, parseInt(e.target.value))} className="border border-slate-300 rounded px-2 py-1 text-sm bg-white focus:outline-none focus:border-blue-500 cursor-pointer">
              <option value="10">10</option>
              <option value="15">15</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
            <span>Item</span>
            <div className="w-px h-4 bg-slate-300 mx-2" />
            <span>dari total <span className="font-bold text-slate-800">{pagination.total}</span></span>
          </div>
          <div className="flex items-center gap-3 mt-4 md:mt-0">
            <span>Halaman</span>
            <select value={pagination.page} onChange={e => fetchData(parseInt(e.target.value), pagination.perPage)} className="border border-slate-300 rounded px-2 py-1 text-sm bg-white focus:outline-none focus:border-blue-500 cursor-pointer">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <span>dari <span className="font-bold text-slate-800">{pagination.totalPages}</span></span>
            <div className="w-px h-4 bg-slate-300 mx-2" />
            <div className="flex gap-2">
              <button disabled={pagination.page <= 1} onClick={() => changePage(-1)} className="p-1 text-slate-400 hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
              </button>
              <button disabled={pagination.page >= pagination.totalPages} onClick={() => changePage(1)} className="p-1 text-slate-400 hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: Create / Edit / View
      ═══════════════════════════════════════════════════════════════════ */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-50/90 backdrop-blur-sm" onClick={closeModal}>
          <div className="w-full max-w-2xl border border-blue-600/30 bg-slate-50 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h3 className="font-display font-bold text-lg text-slate-800 uppercase tracking-wide">
                {modalMode === 'create' ? 'Tambah Data Baru' : modalMode === 'edit' ? `Edit Data #${String(editId).padStart(4,'0')}` : `Detail Data #${String(formData.id).padStart(4,'0')}`}
              </h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-blue-600 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            {/* Body */}
            <form onSubmit={modalMode !== 'view' ? handleSubmit : e => e.preventDefault()} className="p-6 space-y-6">

              {/* Label */}
              <div className="border border-blue-600/20 bg-blue-600/5 p-4">
                <p className="font-mono text-[10px] text-slate-500 tracking-widest uppercase mb-1">Label / Kelas Kerusakan</p>
                {(modalMode === 'view' || !isAdmin) ? (
                  <p className="font-display text-lg font-bold text-blue-600 uppercase">{formData.label}</p>
                ) : (
                  <input
                    name="label"
                    required
                    value={formData.label}
                    onChange={handleFormChange}
                    placeholder="cth: Kerusakan Bearing"
                    className="w-full mt-1 font-mono text-sm bg-white border border-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                )}
              </div>

              {/* Spesifikasi Opsional */}
              <div>
                <h4 className="font-mono text-[10px] text-slate-500 tracking-widest uppercase mb-3">Spesifikasi (Opsional)</h4>
                <div className="grid grid-cols-2 gap-3">
                  {['daya', 'jumlah_pole'].map(key => (
                    <div key={key} className="bg-white/50 p-3">
                      <p className="font-mono text-[10px] text-slate-400 tracking-widest uppercase mb-0.5">{key === 'daya' ? 'Daya (HP)' : 'Jumlah Pole'}</p>
                      {(modalMode === 'view' || !isAdmin) ? (
                        <p className="font-mono text-sm text-slate-800">{formData[key] ?? '—'}</p>
                      ) : (
                        <input
                          name={key}
                          type="number"
                          min={key === 'jumlah_pole' ? 2 : undefined}
                          max={key === 'jumlah_pole' ? 8 : undefined}
                          step={key === 'jumlah_pole' ? 2 : 'any'}
                          value={formData[key]}
                          onChange={handleFormChange}
                          className="w-full font-mono text-sm bg-white border border-slate-200 px-2 py-1 focus:outline-none focus:border-blue-500"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Fitur Gejala */}
              <div>
                <h4 className="font-mono text-[10px] text-slate-500 tracking-widest uppercase mb-3">Fitur / Gejala</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {FEATURE_LABELS.map(f => (
                    <label
                      key={f.key}
                      className={`flex items-center justify-between gap-3 p-3 border transition-colors
                        ${(modalMode === 'view' || !isAdmin) ? 'cursor-default' : 'cursor-pointer hover:bg-blue-50/50'}
                        ${formData[f.key] ? 'border-blue-200 bg-blue-50/30' : 'border-slate-200 bg-white/50'}`}
                    >
                      <span className="font-mono text-xs text-slate-700">{f.label}</span>
                      {(modalMode === 'view' || !isAdmin) ? (
                        <span className={`font-mono text-[10px] px-2 py-0.5 border tracking-widest ${formData[f.key] ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-400'}`}>
                          {formData[f.key] ? 'YA' : 'TIDAK'}
                        </span>
                      ) : (
                        <input
                          type="checkbox"
                          name={f.key}
                          checked={!!formData[f.key]}
                          onChange={handleFormChange}
                          className="w-4 h-4 accent-blue-600"
                        />
                      )}
                    </label>
                  ))}
                </div>
              </div>

              {/* Error */}
              {formError && (
                <div className="border border-red-200 bg-red-50 p-3">
                  <p className="font-mono text-xs text-red-700">{formError}</p>
                </div>
              )}

              {/* Actions — hanya tampil jika admin DAN bukan view mode */}
              {isAdmin && modalMode !== 'view' && (
                <div className="flex gap-3 pt-2">
                  <Button type="submit" className="flex-1 !py-2.5" disabled={formLoading}>
                    {formLoading ? 'Menyimpan...' : modalMode === 'edit' ? 'Simpan Perubahan' : 'Tambah Data'}
                  </Button>
                  <button type="button" onClick={closeModal} className="flex-1 font-mono text-xs font-bold uppercase tracking-widest py-2.5 border border-slate-400 text-slate-600 hover:border-slate-800 hover:bg-slate-50 transition-colors">
                    Batal
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: Import
      ═══════════════════════════════════════════════════════════════════ */}
      {showImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-50/90 backdrop-blur-sm" onClick={closeImport}>
          <div className="w-full max-w-lg border border-blue-600/30 bg-slate-50" onClick={e => e.stopPropagation()}>

            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h3 className="font-display font-bold text-lg text-slate-800 uppercase tracking-wide">Import Dataset</h3>
              <button onClick={closeImport} className="text-slate-400 hover:text-blue-600 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="border-2 border-dashed border-slate-300 bg-white/50 p-8 text-center">
                <svg className="w-10 h-10 text-slate-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M8 12l4 4 4-4M12 4v12"/></svg>
                <p className="font-mono text-xs text-slate-500 mb-3">Pilih file .xlsx atau .csv</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={e => { setImportFile(e.target.files[0]); setImportResult(null); }}
                  className="hidden"
                  id="import-file-input"
                />
                <label htmlFor="import-file-input" className="cursor-pointer font-mono text-xs font-bold uppercase tracking-widest px-4 py-2 border border-blue-600/50 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors">
                  Pilih File
                </label>
                {importFile && (
                  <p className="mt-3 font-mono text-xs text-slate-600 truncate">{importFile.name}</p>
                )}
              </div>

              {/* Import result */}
              {importResult && (
                <div className={`border p-4 ${importResult.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                  <p className={`font-mono text-xs font-bold mb-2 ${importResult.success ? 'text-green-700' : 'text-red-700'}`}>
                    {importResult.message}
                  </p>
                  {importResult.success && (
                    <div className="flex gap-4 font-mono text-xs text-slate-600">
                      <span>✓ Imported: <b className="text-green-700">{importResult.imported}</b></span>
                      <span>✗ Skipped: <b className="text-yellow-700">{importResult.skipped}</b></span>
                    </div>
                  )}
                  {importResult.errors?.length > 0 && (
                    <div className="mt-2 max-h-24 overflow-y-auto space-y-0.5">
                      {importResult.errors.map((err, i) => (
                        <p key={i} className="font-mono text-[10px] text-red-600">Baris {err.row}: {err.reason}</p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-3">
                <Button type="button" onClick={handleImport} className="flex-1 !py-2.5" disabled={!importFile || importLoading}>
                  {importLoading ? 'Mengimpor...' : 'Import Sekarang'}
                </Button>
                <button type="button" onClick={closeImport} className="flex-1 font-mono text-xs font-bold uppercase tracking-widest py-2.5 border border-slate-400 text-slate-600 hover:border-slate-800 transition-colors">
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </AppLayout>
  );
};

export default Dataset;
