import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import AppLayout from '../../layouts/AppLayout';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

/**
 * @fileoverview Halaman Identifikasi Kerusakan — formulir input data dinamo untuk
 * menjalankan prediksi menggunakan model Random Forest via API backend.
 * @module pages/app/Identify
 */

/**
 * @typedef {object} SymptomField
 * @property {string} name  - Nama field/key untuk form state dan payload API.
 * @property {string} label - Label tampilan untuk checkbox gejala.
 */

/**
 * @typedef {object} IdentifyResult
 * @property {boolean} success                          - Status keberhasilan prediksi.
 * @property {string}  [diagnosis]                      - Nama kelas hasil diagnosis.
 * @property {string}  [confidence_pct]                 - Persentase confidence model.
 * @property {string}  [session_id]                     - ID sesi untuk navigasi ke halaman detail.
 * @property {Array<{feature: string, shap_value: number, importance: number}>} [feature_importances]
 *   - Kontribusi setiap fitur gejala berdasarkan nilai SHAP.
 * @property {string}  [message]                        - Pesan error jika `success` false.
 */

/**
 * Halaman Identifikasi Kerusakan Dinamo dengan form input dan panel hasil real-time.
 *
 * Alur kerja:
 * 1. User mengisi spesifikasi mesin (daya, RPM, jumlah pole) — opsional
 * 2. User memilih minimal satu gejala yang teridentifikasi (checkbox)
 * 3. Form dikirim ke `POST /diagnosis/identify` dengan JWT token
 * 4. Hasil prediksi ditampilkan di panel kanan:
 *    - Nama diagnosis dan confidence score dengan progress bar
 *    - Karakteristik penentu (SHAP values) per fitur
 *    - Tombol "Lihat Detail Perhitungan" untuk navigasi ke {@link IdentifyDetail}
 *
 * Layout: dua kolom (form 3/5, hasil 2/5) pada layar besar; satu kolom pada mobile.
 *
 * @component
 * @returns {JSX.Element} Halaman identifikasi dengan form gejala dan panel hasil diagnosis.
 */
const SYMPTOM_FIELDS = [
  { name: 'suara_bising_abnormal', label: 'Suara Bising Abnormal', tooltip: 'Menunjukkan adanya suara bising yang tidak normal saat motor beroperasi atau saat dilakukan uji putar.' },
  { name: 'bau_hangus', label: 'Bau Hangus', tooltip: 'Menunjukkan adanya bau hangus yang berasal dari motor sebagai indikasi kerusakan pada sistem kelistrikan atau gulungan.' },
  { name: 'indikasi_overheating', label: 'Indikasi Overheating', tooltip: 'Menunjukkan adanya indikasi panas berlebih (overheating) pada motor berdasarkan hasil inspeksi visual atau hasil pengujian.' },
  { name: 'putaran_poros_seret', label: 'Putaran Poros Seret', tooltip: 'Menunjukkan poros motor terasa berat atau tidak berputar dengan lancar saat diputar secara manual.' },
  { name: 'getaran_berlebih', label: 'Getaran Berlebih', tooltip: 'Menunjukkan motor mengalami getaran melebihi kondisi normal saat beroperasi.' },
  { name: 'terminal_overheating', label: 'Terminal Overheating', tooltip: 'Menunjukkan adanya tanda panas berlebih atau kerusakan pada terminal box maupun sambungan terminal.' },
  { name: 'kipas_pendingin_rusak', label: 'Kipas Pendingin Rusak', tooltip: 'Menunjukkan kondisi kipas pendingin motor mengalami pelelehan akibat panas berlebih sehingga tidak dapat berfungsi secara normal dalam membantu proses pendinginan motor.' },
  { name: 'cooling_duct_tersumbat', label: 'Cooling Duct Tersumbat', tooltip: 'Menunjukkan saluran pendingin motor mengalami penyumbatan sehingga menghambat proses pendinginan.' },
  { name: 'resistansi_isolasi_tidak_seimbang', label: 'Resistansi Isolasi Tidak Seimbang', tooltip: 'Menunjukkan hasil pengujian resistansi isolasi menggunakan Megger sesuai atau tidak sesuai dengan nilai standar.' },
  { name: 'resistansi_winding_tidak_seimbang', label: 'Resistansi Winding Tidak Seimbang', tooltip: 'Menunjukkan hasil pengujian resistansi kumparan antar fasa berada dalam batas toleransi atau tidak.' },
  { name: 'arus_antar_fasa_tidak_seimbang', label: 'Arus Antar Fasa Tidak Seimbang', tooltip: 'Menunjukkan adanya ketidakseimbangan arus antar fasa saat motor diuji.' },
];

const Identify = () => {
  const navigate = useNavigate();
  const initialFormState = {
    daya: '',
    kecepatan_putaran_rpm: '',
    jumlah_pole: '',
    ...SYMPTOM_FIELDS.reduce((acc, field) => ({ ...acc, [field.name]: false }), {}),
  };

  const [formData, setFormData] = useState(initialFormState);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null); // null means awaiting state

  useEffect(() => {
    Fancybox.bind("[data-fancybox='gallery']", {});
    return () => {
      Fancybox.destroy();
    };
  }, []);

  const diagnosisDefinitions = {
    "Kerusakan Bearing": "Kerusakan pada komponen bearing (bantalan) yang berfungsi mengurangi gesekan pada poros.",
    "Kerusakan Gulungan Stator": "Kerusakan pada lilitan kawat tembaga di dalam stator.",
    "Kerusakan Housing Bearing": "Kerusakan atau keausan pada dudukan bearing (rumah bearing).",
    "Kerusakan Shaft": "Kondisi di mana poros (shaft) motor mengalami bengkok, retak, atau aus.",
    "Kerusakan Terminal": "Kerusakan pada area terminal box akibat sambungan kabel yang longgar, korsleting, atau panas berlebih."
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const resetIdentifyForm = () => {
    setFormData(initialFormState);
    setResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.kecepatan_putaran_rpm !== "") {
      const rpm = parseInt(formData.kecepatan_putaran_rpm, 10);
      if (isNaN(rpm) || rpm < 500 || rpm > 3000) {
        alert("RPM harus berada di antara 500 hingga 3000.");
        return;
      }
    }

    if (formData.jumlah_pole !== "") {
      const pole = parseInt(formData.jumlah_pole, 10);
      if (isNaN(pole) || pole < 2 || pole > 8 || pole % 2 !== 0) {
        alert("Jumlah Pole harus antara 2 hingga 8 dan bernilai genap.");
        return;
      }
    }

    const symptomChecked = SYMPTOM_FIELDS.some((field) => formData[field.name]);
    if (!symptomChecked) {
      alert("Mohon pilih minimal satu gejala yang teridentifikasi.");
      return;
    }

    setIsLoading(true);

    const payload = {
      daya: formData.daya,
      kecepatan_putaran_rpm: formData.kecepatan_putaran_rpm,
      jumlah_pole: formData.jumlah_pole,
      ...SYMPTOM_FIELDS.reduce((acc, field) => ({
        ...acc,
        [field.name]: formData[field.name] ? 'Ya' : 'Tidak',
      }), {}),
    };

    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch("http://127.0.0.1:5000/diagnosis/identify", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setIsLoading(false);
      
      if (res.ok) {
        setResult(data);
      } else {
        setResult({ success: false, message: data.message || 'Gagal melakukan identifikasi.' });
      }
    } catch (err) {
      setIsLoading(false);
      setResult({ success: false, message: 'Gagal terhubung ke server. Coba lagi.' });
    }
  };

  return (
    <AppLayout>
      {/* Header */}
      <section className="mb-10 relative">
        <div className="absolute -top-10 -left-10 w-48 h-48 bg-blue-700/5 blur-3xl rounded-full pointer-events-none"></div>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-1 h-8 bg-blue-600"></div>
          <h1 className="text-3xl lg:text-4xl font-display font-bold text-slate-800 uppercase tracking-wide">
            Identifikasi Kerusakan
          </h1>
        </div>
        <p className="font-mono text-sm text-slate-500 ml-4 border-l border-slate-200 pl-4">
          Masukkan data spesifikasi, gejala, dan pengukuran dinamo untuk memulai identifikasi.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-3">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Spesifikasi Mesin */}
            <div className="border border-slate-200 bg-slate-100/50 p-6">
              <h2 className="font-display text-sm font-bold uppercase tracking-widest text-blue-600 mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"></path>
                </svg>
                Spesifikasi Mesin
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1">
                  <Input name="daya" label="Daya (HP)" tooltip="Besarnya daya output motor induksi dalam satuan Horsepower (HP)." type="number" step="0.5" min="0" value={formData.daya} onChange={handleChange} required={false} />
                </div>
                <div className="md:col-span-1">
                  <Input name="kecepatan_putaran_rpm" label="RPM" tooltip="Kecepatan putaran rotor per menit (Revolutions Per Minute) pada kondisi nominal. (500 - 3000)" type="number" step="1" min="500" max="3000" value={formData.kecepatan_putaran_rpm} onChange={handleChange} required={false} />
                </div>
                <div className="md:col-span-1">
                  <Input name="jumlah_pole" label="Jumlah Pole" tooltip="Banyaknya kutub magnet pada stator motor. Harus bernilai genap (2, 4, 6, 8)." type="number" step="2" min="2" max="8" value={formData.jumlah_pole} onChange={handleChange} required={false} />
                </div>
              </div>
            </div>

            {/* Gejala */}
            <div className="border border-slate-200 bg-slate-100/50 p-6">
              <h2 className="font-display text-sm font-bold uppercase tracking-widest text-blue-600 mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                </svg>
                Gejala Yang Teridentifikasi
              </h2>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {SYMPTOM_FIELDS.map((symptom) => (
                  <label key={symptom.name} htmlFor={symptom.name} className="flex items-center gap-3 p-3 border border-slate-200 hover:border-blue-600/30 cursor-pointer transition-colors group">
                    <div className="relative flex-shrink-0">
                      <input
                        type="checkbox"
                        name={symptom.name}
                        id={symptom.name}
                        checked={formData[symptom.name]}
                        onChange={handleChange}
                        className="peer sr-only"
                      />
                      <div className="w-5 h-5 border border-slate-300 bg-white peer-checked:bg-blue-600 peer-checked:border-blue-600 transition-all flex items-center justify-center">
                        <svg className="w-3 h-3 text-white hidden peer-checked:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                        </svg>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-slate-600 group-hover:text-slate-800 tracking-wider uppercase transition-colors">
                      {symptom.label}
                    </span>
                    {symptom.tooltip && (
                      <div className="relative group/tooltip flex items-center ml-auto" onClick={(e) => e.preventDefault()}>
                        <svg className="w-4 h-4 text-slate-300 hover:text-blue-600 cursor-help transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <div className="absolute bottom-full right-0 lg:left-1/2 lg:-translate-x-1/2 mb-2 hidden group-hover/tooltip:block w-56 p-3 bg-slate-800 text-white text-[10px] font-sans normal-case tracking-normal rounded shadow-lg z-50 pointer-events-none before:content-[''] before:absolute before:top-full before:right-2 lg:before:left-1/2 lg:before:-translate-x-1/2 before:border-4 before:border-transparent before:border-t-slate-800 leading-relaxed">
                          {symptom.tooltip}
                        </div>
                      </div>
                    )}
                  </label>
                ))}
              </div>
            </div>

            {/* Submit */}
            <div className="flex flex-col md:flex-row gap-4 mt-4">
              <div className="w-full md:w-1/3">
                <Button type="button" onClick={resetIdentifyForm} className="border !bg-white !text-slate-600 !border-slate-400 hover:!border-slate-800 hover:!bg-slate-50">
                  Reset
                </Button>
              </div>
              <div className="w-full md:w-2/3">
                <Button type="submit" showSpinner={true} isLoading={isLoading} iconSvg='<svg class="w-5 h-5 hidden md:block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="square" stroke-linejoin="miter" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>'>
                  {isLoading ? 'Mengidentifikasi...' : 'Jalankan Identifikasi'}
                </Button>
              </div>
            </div>
          </form>
        </div>

        {/* Result Column */}
        <div className="lg:col-span-2 space-y-6 lg:sticky lg:top-24 self-start">
          {!result && !isLoading && (
            <div id="result-placeholder" className="border border-slate-200 bg-slate-100/50 p-8 flex flex-col items-center justify-center text-center min-h-[300px]">
              <div className="w-20 h-20 border border-slate-300 rounded-full flex items-center justify-center mb-6 relative">
                <div className="absolute inset-0 border-t border-blue-600/30 rounded-full animate-spin" style={{ animationDuration: '4s' }}></div>
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                </svg>
              </div>
              <p className="font-mono text-xs text-slate-400 tracking-widest uppercase">Menunggu Data Input</p>
              <p className="font-mono text-[10px] text-slate-400 tracking-wider mt-2">Isi form dan jalankan identifikasi</p>
            </div>
          )}

          {isLoading && (
             <div className="border border-slate-200 bg-slate-100/50 p-8 flex flex-col items-center justify-center text-center min-h-[300px]">
               <svg className="animate-spin w-10 h-10 text-blue-600/50 mb-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
               </svg>
               <p className="font-mono text-xs text-slate-500 tracking-widest uppercase">Sedang menganalisis...</p>
             </div>
          )}

          {result && (
            <div id="result-card" className="space-y-4">
              {result.success ? (
                <>
                  <div className="border border-blue-600/30 bg-white/80 p-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-blue-600/5 blur-2xl rounded-full"></div>
                    <div className="relative">
                      <p className="font-mono text-xs text-slate-500 tracking-widest uppercase mb-2">Hasil Identifikasi</p>
                      <h3 className="text-2xl font-display font-bold uppercase tracking-wide text-blue-600">
                        {result.diagnosis}
                      </h3>
                      <div className="mt-4 flex items-center gap-3">
                        <div className="flex-grow bg-white h-2 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-600 transition-all duration-700" style={{ width: result.confidence_pct }}></div>
                        </div>
                        <span className="font-mono text-sm text-blue-600 font-bold min-w-[4rem] text-right">{result.confidence_pct}</span>
                      </div>
                      <p className="font-mono text-xs text-slate-400 tracking-wider mt-1 mb-4">Confidence Score</p>
                      
                      {result.diagnosis_image && (
                        <a 
                          href={`http://127.0.0.1:5000${result.diagnosis_image}`}
                          data-fancybox="gallery"
                          data-caption={`<div class="text-left font-sans"><h3 class="text-xl font-bold mb-2">${result.diagnosis}</h3><p class="text-sm opacity-90">${diagnosisDefinitions[result.diagnosis] || "Detail tidak tersedia."}</p></div>`}
                          className="mt-2 mb-1 rounded-lg overflow-hidden border-2 border-slate-100 shadow-sm relative group cursor-pointer block"
                        >
                          <img 
                            src={`http://127.0.0.1:5000${result.diagnosis_image}`} 
                            alt={`Ilustrasi ${result.diagnosis}`} 
                            className="w-full h-auto object-cover max-h-56 transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/80 to-transparent p-3 pt-12 flex justify-between items-end">
                            <p className="text-white/90 text-[10px] font-mono tracking-widest uppercase flex items-center gap-2">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                              Ilustrasi Kerusakan
                            </p>
                            <div className="bg-white/20 backdrop-blur-sm p-1.5 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path></svg>
                            </div>
                          </div>
                        </a>
                      )}
                    </div>
                  </div>

                  {result.feature_importances && result.feature_importances.length > 0 && (
                    <div className="border border-slate-200 bg-slate-100/50 p-6">
                      <h4 className="font-mono text-xs text-slate-500 tracking-widest uppercase mb-4" title="Dihitung menggunakan metode SHAP">
                        Karakteristik Penentu (SHAP)
                      </h4>
                      <div className="space-y-2">
                        {result.feature_importances.map((item, idx) => {
                          const isPositive = item.shap_value >= 0;
                          return (
                            <div key={idx} className="flex items-center gap-2">
                              <span className="font-mono text-[10px] text-slate-800 tracking-wider w-36 truncate uppercase flex-shrink-0" title={item.feature}>
                                {item.feature}
                              </span>
                              <div className="flex-grow bg-white h-1.5 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full transition-all duration-700 ${isPositive ? 'bg-green-500' : 'bg-red-500'}`} 
                                  style={{ width: `${item.importance}%` }}
                                ></div>
                              </div>
                              <div className="flex flex-col items-end w-12 flex-shrink-0">
                                <span className={`font-mono text-[10px] ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                                  {isPositive ? '+' : ''}{item.shap_value?.toFixed(4)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-4 flex justify-between font-mono text-[9px] text-slate-400 uppercase tracking-widest">
                        <span><span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-1"></span> Mendukung Prediksi</span>
                        <span><span className="inline-block w-2 h-2 bg-red-500 rounded-full mr-1"></span> Melawan Prediksi</span>
                      </div>
                    </div>
                  )}

                  {/* Detail Perhitungan Button */}
                  <div className="pt-4 border-t border-slate-200 mt-6">
                    <Button 
                      type="button" 
                      onClick={() => navigate(`/identify/detail/${result.session_id}`)}
                      className="border !bg-white !text-blue-600 !border-blue-300 hover:!border-blue-600 hover:!bg-blue-50 w-full"
                    >
                      Lihat Detail Perhitungan
                    </Button>
                  </div>
                </>
              ) : (
                <div className="border border-red-300 bg-red-50 p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    <p className="font-mono text-xs text-red-600 tracking-widest uppercase">Gagal Melakukan Identifikasi</p>
                  </div>
                  <p className="font-mono text-sm text-red-800 ml-7">{result.message}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

    </AppLayout>
  );
};

export default Identify;
