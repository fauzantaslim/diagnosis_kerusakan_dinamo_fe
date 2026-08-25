import React, { useState } from 'react';
import AppLayout from '../../layouts/AppLayout';
import Button from '../../components/ui/Button';

/**
 * @fileoverview Halaman Evaluasi Model — menjalankan GridSearchCV dan menampilkan
 * metrik performa model Random Forest secara komprehensif.
 * @module pages/app/Evaluation
 */

/**
 * @typedef {object} ClassMetric
 * @property {string} class     - Nama kelas/label.
 * @property {string} precision - Precision dalam persen.
 * @property {string} recall    - Recall dalam persen.
 * @property {string} f1_score  - F1-Score dalam persen.
 */

/**
 * @typedef {object} ConfusionMatrixRow
 * @property {string} true_class             - Nama kelas aktual (true label).
 * @property {Object.<string, number>} predictions - Prediksi per kelas (key = nama kelas, value = count).
 */

/**
 * @typedef {object} EvaluationResult
 * @property {boolean} success               - Status keberhasilan evaluasi.
 * @property {number}  n_total               - Total sampel data.
 * @property {number}  n_train               - Jumlah sampel training (80%).
 * @property {number}  n_test                - Jumlah sampel testing (20%).
 * @property {string}  accuracy              - Akurasi model dalam persen.
 * @property {Object.<string, *>} best_parameters - Parameter optimal dari GridSearchCV.
 * @property {string[]} classes              - Daftar nama kelas.
 * @property {ConfusionMatrixRow[]} confusion_matrix - Data confusion matrix.
 * @property {ClassMetric[]} class_metrics   - Metrik per kelas (precision, recall, F1).
 */

/**
 * Halaman Evaluasi Model untuk menguji dan mengevaluasi performa Random Forest.
 *
 * Fitur-fitur halaman:
 * - **Trigger GridSearchCV** melalui tombol "Jalankan Pengujian"
 * - **Informasi split data** 80:20 (training/testing)
 * - **Parameter optimal** hasil GridSearchCV
 * - **Overall accuracy** dalam format besar
 * - **Confusion Matrix** interaktif dengan highlight diagonal
 * - **Metrik per kelas** (Precision, Recall, F1-Score)
 * - **SHAP Summary Plot** sebagai gambar dari endpoint backend
 *
 * Endpoint API: `GET http://127.0.0.1:5000/api/evaluation/run`
 *
 * @component
 * @returns {JSX.Element} Halaman evaluasi dengan panel kontrol dan section hasil metrik.
 */
const Evaluation = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Role check
  const currentUser = JSON.parse(localStorage.getItem('current_user') || '{"role":"user"}');
  const isAdmin = currentUser.role === 'admin';

  const runEvaluation = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch('http://127.0.0.1:5000/api/evaluation/run', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setResult(data);
      } else {
        setError(data.message || 'Gagal menjalankan evaluasi.');
      }
    } catch (err) {
      console.error(err);
      setError('Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-1 h-6 bg-blue-600"></div>
          <h1 className="text-2xl font-display font-bold text-slate-800 tracking-tight uppercase">Evaluasi Model</h1>
        </div>
        <p className="text-sm font-mono text-slate-500 pl-4 border-l border-slate-200 ml-1">
          Pengujian hyperparameter Random Forest menggunakan GridSearch dan evaluasi akurasi.
        </p>
      </div>

      {/* Control Panel */}
      <div className="p-6 bg-white border border-slate-200 shadow-sm border-l-4 border-l-blue-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h3 className="font-mono text-sm font-bold text-slate-800 uppercase tracking-widest mb-1">
              Jalankan GridSearch
            </h3>
            <p className="text-xs font-mono text-slate-500">
              Mencari kombinasi hyperparameter terbaik dan mengevaluasi dataset 80:20.
            </p>
          </div>
          {isAdmin ? (
            <Button 
              onClick={runEvaluation} 
              disabled={loading}
              className="w-full md:w-auto flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Memproses...</span>
                </>
              ) : (
                <span>Jalankan Pengujian</span>
              )}
            </Button>
          ) : (
            <div className="flex items-center gap-2 font-mono text-xs text-amber-600 border border-amber-200 bg-amber-50 px-4 py-2">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              Hanya admin yang dapat menjalankan evaluasi.
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-600 font-mono text-sm rounded-none">
          {error}
        </div>
      )}

      {/* Results Section */}
      {result && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Split Info */}
            <div className="p-6 bg-white border border-slate-200 shadow-sm">
              <h3 className="font-mono text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Data Split (80:20)</h3>
              <div className="space-y-3 font-mono text-sm">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-600">Total Data</span>
                  <span className="font-bold text-slate-800">{result.n_total}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-600">Training Set</span>
                  <span className="font-bold text-blue-600">{result.n_train}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Testing Set</span>
                  <span className="font-bold text-amber-600">{result.n_test}</span>
                </div>
              </div>
            </div>

            {/* Best Params */}
            <div className="p-6 bg-white border border-slate-200 shadow-sm">
              <h3 className="font-mono text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Parameter Optimal</h3>
              <div className="space-y-3 font-mono text-sm">
                {Object.entries(result.best_parameters).map(([key, val]) => (
                  <div key={key} className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-600">{key}</span>
                    <span className="font-bold text-emerald-600">{val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Accuracy */}
            <div className="p-6 bg-white border border-slate-200 shadow-sm flex flex-col justify-center items-center text-center bg-blue-50 border-none">
              <h3 className="font-mono text-xs font-bold text-blue-600 uppercase tracking-widest mb-2">Overall Accuracy</h3>
              <div className="text-5xl font-display font-bold text-slate-800">
                {result.accuracy}%
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="flex flex-col gap-6">
              {/* Confusion Matrix */}
              <div className="p-0 bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                  <h3 className="font-mono text-xs font-bold text-slate-800 uppercase tracking-widest">Confusion Matrix</h3>
                </div>
                <div className="p-6 overflow-x-auto">
                  <table className="w-full text-left border-collapse font-mono text-xs">
                    <thead>
                      <tr>
                        <th className="p-2 border-b-2 border-slate-300 text-slate-500">True \ Pred</th>
                        {result.classes.map(c => (
                          <th key={c} className="p-2 border-b-2 border-slate-300 text-slate-800 text-center">{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.confusion_matrix.map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                          <td className="p-2 border-b border-slate-200 font-bold text-slate-700">{row.true_class}</td>
                          {result.classes.map(c => {
                            const val = row.predictions[c];
                            const isDiagonal = row.true_class === c;
                            return (
                              <td 
                                key={c} 
                                className={`p-2 border-b border-slate-200 text-center ${isDiagonal ? 'bg-emerald-50 text-emerald-700 font-bold' : 'text-slate-500'}`}
                              >
                                {val}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Class Metrics */}
              <div className="p-0 bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                  <h3 className="font-mono text-xs font-bold text-slate-800 uppercase tracking-widest">Metrik Klasifikasi per Kelas</h3>
                </div>
                <div className="p-6 overflow-x-auto">
                  <table className="w-full text-left border-collapse font-mono text-xs">
                    <thead>
                      <tr>
                        <th className="p-2 border-b-2 border-slate-300 text-slate-500">Kelas</th>
                        <th className="p-2 border-b-2 border-slate-300 text-slate-800 text-center">Precision</th>
                        <th className="p-2 border-b-2 border-slate-300 text-slate-800 text-center">Recall</th>
                        <th className="p-2 border-b-2 border-slate-300 text-slate-800 text-center">F1-Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.class_metrics.map((metric, i) => (
                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                          <td className="p-2 border-b border-slate-200 font-bold text-slate-700">{metric.class}</td>
                          <td className="p-2 border-b border-slate-200 text-center text-slate-600">{metric.precision}%</td>
                          <td className="p-2 border-b border-slate-200 text-center text-slate-600">{metric.recall}%</td>
                          <td className="p-2 border-b border-slate-200 text-center font-bold text-blue-600">{metric.f1_score}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Feature Importance SHAP */}
            <div className="p-0 bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-4 border-b border-slate-200 bg-slate-50">
                <h3 className="font-mono text-xs font-bold text-slate-800 uppercase tracking-widest">Feature Importance (SHAP Summary)</h3>
              </div>
              <div className="p-6 flex items-center justify-center bg-white min-h-[400px]">
                <img 
                  src={`http://127.0.0.1:5000/api/evaluation/shap-plot?t=${new Date().getTime()}`} 
                  alt="SHAP Summary Plot" 
                  className="max-w-full h-auto object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
    </AppLayout>
  );
};

export default Evaluation;
