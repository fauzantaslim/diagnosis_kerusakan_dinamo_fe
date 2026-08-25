import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AppLayout from '../../layouts/AppLayout';
import TreeVisualizer from '../../components/ui/TreeVisualizer';
import Button from '../../components/ui/Button';

/**
 * @fileoverview Halaman Detail Perhitungan Identifikasi — menampilkan transparansi
 * algoritma Random Forest per sesi: bootstrap sampling, visualisasi decision tree,
 * voting mayoritas, dan kalkulasi SHAP value secara manual.
 * @module pages/app/IdentifyDetail
 */

/**
 * @typedef {object} SessionData
 * @property {boolean}  success         - Status keberhasilan fetch sesi.
 * @property {string}   diagnosis       - Hasil diagnosis akhir sesi.
 * @property {number}   n_trees         - Jumlah decision tree dalam ensemble.
 * @property {Array<{tree_id: number, vote: string}>} votes - Voting per tree.
 * @property {Object.<string, number>} majority_votes - Akumulasi vote per kelas.
 * @property {object}   [shap_detail]   - Detail kalkulasi SHAP (lihat `SHAPDetail`).
 */

/**
 * @typedef {object} SHAPDetail
 * @property {number}   base_value        - Nilai base (prior) model.
 * @property {Array<{feature: string, shap_value: number, abs_shap: number, importance_pct: string}>} shap_values
 *   - SHAP value per fitur gejala.
 * @property {{base_plus_shap: number, prediction: number}} validation - Validasi kalkulasi SHAP.
 * @property {{n_features: number, n_subsets_per_feature: number, total_evaluations: number}} calculation_info
 *   - Informasi evaluasi kalkulasi.
 */

/**
 * @typedef {object} TreeState
 * @property {import('../../components/ui/TreeVisualizer').FlowNode[]} nodes - Node untuk React Flow.
 * @property {import('../../components/ui/TreeVisualizer').FlowEdge[]} edges - Edge untuk React Flow.
 * @property {object}  [sampling_detail] - Detail bootstrap sampling untuk tree terpilih.
 * @property {boolean} isLoading         - Status loading data tree.
 * @property {string|null} error         - Pesan error jika fetch gagal.
 */

/**
 * Halaman Detail Perhitungan yang menampilkan transparansi algoritma Random Forest.
 *
 * Data diambil berdasarkan `sessionId` dari URL params (`/identify/detail/:sessionId`).
 *
 * Fitur-fitur halaman:
 * - **Bootstrap Sampling** — tabel sampel data acak (with replacement) per tree
 * - **SHAP Value Manual** — tabel φ (phi) nilai per fitur dengan validasi matematis
 * - **Voting Mayoritas** — distribusi vote setiap kelas dari semua tree
 * - **Visualisasi Decision Tree** — canvas interaktif via {@link TreeVisualizer}
 *   dengan pemilihan tree via dropdown
 * - **Node Detail Panel** — detail kalkulasi split (Gini Impurity, Weighted Gini,
 *   Gini Gain, Feature Selection) saat node diklik
 *
 * Endpoint API:
 * - `GET /api/rf/trees/:sessionId`      — ringkasan sesi (voting, SHAP, n_trees)
 * - `GET /api/rf/tree/:sessionId/:treeId` — data node & edge satu decision tree
 *
 * @component
 * @returns {JSX.Element} Halaman detail perhitungan Random Forest dengan visualisasi interaktif.
 */
const IdentifyDetail = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  
  const [sessionData, setSessionData] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState(null);

  const [selectedTreeId, setSelectedTreeId] = useState(0);
  const [treeData, setTreeData] = useState({ nodes: [], edges: [], isLoading: false, error: null });
  
  const [selectedNode, setSelectedNode] = useState(null); // For node details modal
  const [visibleRows, setVisibleRows] = useState(20); // Lazy loading rows

  useEffect(() => {
    fetchSessionSummary();
  }, [sessionId]);

  const fetchSessionSummary = async () => {
    setSessionLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`http://127.0.0.1:5000/api/rf/trees/${sessionId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setSessionData(data);
        fetchTreeData(0); // Fetch first tree automatically
      } else {
        setSessionError(data.message || 'Gagal memuat ringkasan sesi.');
      }
    } catch (err) {
      setSessionError('Gagal terhubung ke server.');
    } finally {
      setSessionLoading(false);
    }
  };

  const fetchTreeData = async (treeId) => {
    setSelectedTreeId(treeId);
    setSelectedNode(null); // Reset node selection
    setVisibleRows(20); // Reset visible rows
    setTreeData(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(`http://127.0.0.1:5000/api/rf/tree/${sessionId}/${treeId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        // Map backend nodes to React Flow format
        const mappedNodes = data.nodes.map(n => {
          const isLeaf = n.data.type === 'leaf';
          let bgColor = '#2563eb'; // blue for decision nodes
          let text = `Gini: ${n.data.gini || 0}`;
          
          if (isLeaf) {
            bgColor =  '#dc2626'; //red for leaves
            text = n.data.label;
          } else {
            text = n.data.feature_name;
          }

          return {
            id: n.id,
            position: n.position || { x: 0, y: 0 },
            data: { 
              label: text,
              raw: n.data // Keep raw data for modal
            },
            style: {
              backgroundColor: bgColor,
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              padding: '10px',
              fontSize: '12px',
              textAlign: 'center',
              width: 150,
              cursor: 'pointer'
            }
          };
        });

        const mappedEdges = data.edges.map(e => ({
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label || '', 
          style: { stroke: '#94a3b8' }
        }));

        setTreeData({ 
          nodes: mappedNodes, 
          edges: mappedEdges, 
          sampling_detail: data.sampling_detail,
          isLoading: false, 
          error: null 
        });
      } else {
        setTreeData(prev => ({ ...prev, isLoading: false, error: data.message }));
      }
    } catch (err) {
      setTreeData(prev => ({ ...prev, isLoading: false, error: 'Gagal memuat struktur pohon keputusan.' }));
    }
  };

  const handleNodeClick = (event, node) => {
    setSelectedNode(node.data.raw);
  };

  return (
    <AppLayout>
      {/* Header */}
      <section className="mb-8 relative">
        <div className="absolute -top-10 -left-10 w-48 h-48 bg-blue-700/5 blur-3xl rounded-full pointer-events-none"></div>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-1 h-8 bg-blue-600"></div>
          <h1 className="text-3xl lg:text-4xl font-display font-bold text-slate-800 uppercase tracking-wide">
            Detail Perhitungan
          </h1>
        </div>
        <p className="font-mono text-sm text-slate-500 ml-4 border-l border-slate-200 pl-4 mb-4">
          Visualisasi algoritma Random Forest dan struktur decision tree.
        </p>
        <Button onClick={() => navigate('/identify')} className="ml-4 !py-1.5 !px-3 !text-xs border !bg-white !text-slate-600 !border-slate-300 hover:!bg-slate-50">
           &larr; Kembali
        </Button>
      </section>

      {sessionLoading ? (
        <div className="border border-slate-200 bg-slate-100/50 p-8 flex flex-col items-center justify-center min-h-[300px]">
          <svg className="animate-spin w-10 h-10 text-blue-600/50 mb-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
          </svg>
          <p className="font-mono text-xs text-slate-500 tracking-widest uppercase">Memuat Rekapitulasi...</p>
        </div>
      ) : sessionError ? (
        <div className="border border-red-300 bg-red-50 p-6 text-red-700 font-mono text-sm">
          {sessionError}
        </div>
      ) : sessionData && (
        <div className="flex flex-col gap-6">
          
          {/* Bootstrap Sampling - Moved to top */}
          {treeData.sampling_detail?.bootstrap && (
            <div className="border border-slate-200 bg-white p-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
              <div className="flex flex-col md:flex-row gap-6 md:items-start justify-between">
                <div className="md:w-1/2">
                  <h3 className="font-display text-sm font-bold uppercase tracking-widest text-blue-600 mb-2">
                    Bootstrap Sampling Tree #{selectedTreeId + 1}
                  </h3>
                  <p className="font-mono text-[10px] text-slate-500 mb-4 leading-relaxed bg-slate-50 p-3 border border-slate-100">
                    {treeData.sampling_detail.bootstrap.note}
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 border border-slate-100 p-3 text-center">
                      <p className="font-mono text-xl font-bold text-slate-700">{treeData.sampling_detail.bootstrap.n_unique_samples}</p>
                      <p className="font-mono text-[9px] text-slate-500 uppercase tracking-widest mt-1">Sampel Unik</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-3 text-center">
                      <p className="font-mono text-xl font-bold text-slate-700">{treeData.sampling_detail.bootstrap.n_oob_samples}</p>
                      <p className="font-mono text-[9px] text-slate-500 uppercase tracking-widest mt-1">Sampel OOB</p>
                    </div>
                  </div>
                </div>

                <div className="md:w-1/2">
                  <p className="font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-2 border-b border-slate-100 pb-1">
                    Distribusi Kelas (Bootstrap)
                  </p>
                  <div className="space-y-2">
                    {Object.entries(treeData.sampling_detail.bootstrap.class_distribution_bootstrap || {}).map(([cls, cnt]) => (
                      <div key={cls} className="flex justify-between items-center bg-slate-50/50 p-2 border border-slate-50">
                        <span className="font-mono text-[10px] text-slate-600 uppercase">{cls}</span>
                        <span className="font-mono text-xs font-bold text-slate-700">{cnt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Full Width Table for Sample Data */}
              {treeData.sampling_detail.bootstrap.sample_rows && (
                <div className="mt-8 border-t border-slate-200 pt-6">
                  <div className="flex justify-between items-end mb-4 border-b border-slate-100 pb-2">
                    <div>
                      <h4 className="font-display text-sm font-bold uppercase tracking-widest text-slate-700">
                        Cuplikan Data Mentah (Dari 80% Dataset Training)
                      </h4>
                      <p className="font-mono text-[10px] text-slate-500 mt-1">
                        Diacak dengan pengembalian (With Replacement)
                      </p>
                    </div>
                  </div>
                  <div className="overflow-x-auto overflow-y-auto max-h-[500px] border border-slate-200 rounded">
                    <table className="w-full text-left border-collapse min-w-[1200px]">
                      <thead className="bg-slate-50 shadow-sm sticky top-0 z-10">
                        <tr className="font-mono text-[9px] uppercase tracking-widest text-slate-500">
                          <th className="p-3 border-b border-slate-200">Data Point</th>
                          <th className="p-3 border-b border-slate-200 text-center">Bising Abnormal</th>
                          <th className="p-3 border-b border-slate-200 text-center">Bau Hangus</th>
                          <th className="p-3 border-b border-slate-200 text-center">Overheating</th>
                          <th className="p-3 border-b border-slate-200 text-center">Poros Seret</th>
                          <th className="p-3 border-b border-slate-200 text-center">Getaran</th>
                          <th className="p-3 border-b border-slate-200 text-center">Term. Panas</th>
                          <th className="p-3 border-b border-slate-200 text-center">Kipas Rusak</th>
                          <th className="p-3 border-b border-slate-200 text-center">Duct Sumbat</th>
                          <th className="p-3 border-b border-slate-200 text-center">R. Isolasi Unbal.</th>
                          <th className="p-3 border-b border-slate-200 text-center">R. Winding Unbal.</th>
                          <th className="p-3 border-b border-slate-200 text-center">Arus Unbal.</th>
                          <th className="p-3 border-b border-slate-200 bg-blue-50 text-blue-700">Class Label</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono text-[10px]">
                        {treeData.sampling_detail.bootstrap.sample_rows.slice(0, visibleRows).map((row, idx) => (
                          <tr key={idx} className="border-b border-slate-100 last:border-0 bg-white hover:bg-slate-50">
                            <td className="p-3 whitespace-nowrap">
                              <span className="bg-slate-100 border border-slate-200 px-2 py-1 rounded font-bold text-slate-600">
                                P{row.original_index !== undefined ? row.original_index + 1 : idx + 1}
                              </span>
                            </td>
                            {row.features.map((val, fIdx) => (
                              <td key={fIdx} className="p-3 text-center border-l border-slate-50">
                                <span className={val === 1 ? 'font-bold text-slate-800' : 'text-slate-300'}>
                                  {val}
                                </span>
                              </td>
                            ))}
                            <td className={`p-3 font-bold whitespace-nowrap border-l border-slate-200 ${row.label === 'Motor Normal' ? 'text-green-600' : 'text-red-600'}`}>
                              {row.label}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {treeData.sampling_detail.bootstrap.sample_rows.length > visibleRows && (
                    <div className="mt-4 flex justify-center">
                      <button 
                        onClick={() => setVisibleRows(prev => prev + 20)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[10px] font-bold py-2 px-6 rounded uppercase tracking-widest transition-colors"
                      >
                        Muat Lebih Banyak ({treeData.sampling_detail.bootstrap.sample_rows.length - visibleRows} tersisa)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SHAP Manual Calculation Details */}
          {sessionData?.shap_detail && (
            <div className="border border-slate-200 bg-white p-6 relative overflow-hidden mt-6">
              <div className="absolute top-0 left-0 w-1 h-full bg-purple-500"></div>
              <div className="flex flex-col gap-6">
                <div>
                  <h3 className="font-display text-sm font-bold uppercase tracking-widest text-purple-600 mb-2">
                    Exact Shapley Value (SHAP) Calculation
                  </h3>
                  <p className="font-mono text-[10px] text-slate-500 mb-4 leading-relaxed bg-slate-50 p-3 border border-slate-100">
                    Nilai SHAP dihitung secara manual dan matematis menggunakan rumus teori permainan koalisi. 
                    Mengevaluasi {sessionData.shap_detail.calculation_info?.n_subsets_per_feature || 1024} kombinasi subset 
                    untuk setiap {sessionData.shap_detail.calculation_info?.n_features || 11} gejala (Total {sessionData.shap_detail.calculation_info?.total_evaluations || 22528} evaluasi pohon).
                  </p>
                </div>

                <div className="flex flex-col md:flex-row gap-6">
                  {/* Validation Math */}
                  <div className="md:w-1/3 space-y-3 bg-purple-50/50 p-4 border border-purple-100">
                    <h4 className="font-mono text-[10px] font-bold text-purple-800 uppercase tracking-widest border-b border-purple-200 pb-2">
                      Validasi SHAP
                    </h4>
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-slate-500">Base Value (Prior)</span>
                      <span className="font-bold">{sessionData.shap_detail.base_value?.toFixed(4)}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-slate-500">Σ SHAP Values</span>
                      <span className="font-bold">
                        {sessionData.shap_detail.shap_values ? 
                          sessionData.shap_detail.shap_values.reduce((sum, item) => sum + item.shap_value, 0).toFixed(4) 
                          : '0.0000'}
                      </span>
                    </div>
                    <div className="border-t border-purple-200 pt-2 flex justify-between items-center text-sm font-mono font-bold text-purple-700">
                      <span>Total Probabilitas</span>
                      <span>{sessionData.shap_detail.validation?.base_plus_shap?.toFixed(4)}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono mt-1">
                      <span className="text-slate-400">Prediksi Aktual Tree</span>
                      <span className="text-slate-500">{sessionData.shap_detail.validation?.prediction?.toFixed(4)}</span>
                    </div>
                  </div>

                  {/* Feature SHAP Values */}
                  <div className="md:w-2/3 border border-slate-200 rounded overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50">
                        <tr className="font-mono text-[9px] uppercase tracking-widest text-slate-500 border-b border-slate-200">
                          <th className="p-3 border-r border-slate-200">Gejala (Fitur)</th>
                          <th className="p-3 border-r border-slate-200 text-right">Nilai SHAP (φ)</th>
                          <th className="p-3 border-r border-slate-200 text-right">Absolut |φ|</th>
                          <th className="p-3 text-right">Kontribusi (%)</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono text-[10px]">
                        {sessionData.shap_detail.shap_values?.map((item, idx) => (
                          <tr key={idx} className="border-b border-slate-100 last:border-0 bg-white hover:bg-slate-50">
                            <td className="p-3 border-r border-slate-200 uppercase font-bold text-slate-700">{item.feature}</td>
                            <td className={`p-3 border-r border-slate-200 text-right font-bold ${item.shap_value > 0 ? 'text-green-600' : item.shap_value < 0 ? 'text-red-600' : 'text-slate-400'}`}>
                              {item.shap_value > 0 ? '+' : ''}{item.shap_value?.toFixed(5)}
                            </td>
                            <td className="p-3 border-r border-slate-200 text-right text-slate-500">{item.abs_shap?.toFixed(5)}</td>
                            <td className="p-3 text-right text-blue-600 font-bold">{item.importance_pct}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-6">
          
          {/* Sidebar Summary */}
          <div className="lg:col-span-1 space-y-6">
            <div className="border border-slate-200 bg-slate-100/50 p-6">
              <h3 className="font-display text-sm font-bold uppercase tracking-widest text-blue-600 mb-4">
                Voting Mayoritas
              </h3>
              <div className="space-y-3">
                {Object.entries(sessionData.majority_votes || {}).map(([className, count], idx) => {
                  const isWinner = className === sessionData.diagnosis;
                  return (
                    <div key={idx} className={`p-3 border ${isWinner ? 'border-blue-500 bg-blue-50/50' : 'border-slate-200 bg-white'}`}>
                      <p className="font-mono text-xs text-slate-500 uppercase tracking-widest mb-1">{className}</p>
                      <div className="flex items-end justify-between">
                        <span className={`text-2xl font-bold font-display ${isWinner ? 'text-blue-600' : 'text-slate-700'}`}>
                          {count}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">VOTES</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="font-mono text-[10px] text-slate-500 mt-4 leading-relaxed">
                Hasil diagnosis ditentukan berdasarkan kelas dengan jumlah voting terbanyak dari total <span className="font-bold text-slate-700">{sessionData.n_trees}</span> trees.
              </p>
            </div>
            
            {/* Removed Bootstrap Sampling from sidebar */}
          </div>

          {/* Tree Visualization */}
          <div className="lg:col-span-3 border border-slate-200 bg-white flex flex-col relative overflow-hidden min-h-[600px]">
             {/* Toolbar */}
             <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50 z-10 gap-4">
                <div className="flex flex-col gap-1">
                  <div className="font-mono text-sm text-slate-600">
                    <span className="font-bold text-slate-800">Struktur Decision Tree</span>
                    <span className="hidden sm:inline"> — Klik node untuk melihat proses split.</span>
                  </div>
                  {sessionData.votes && (() => {
                    const currentVote = sessionData.votes.find(v => v.tree_id === selectedTreeId)?.vote || 'N/A';
                    const isNormal = currentVote === 'Motor Normal';
                    return (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="font-mono text-[10px] text-slate-500 uppercase tracking-widest">Prediksi Tree #{selectedTreeId + 1}:</span>
                        <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-widest border ${
                           isNormal 
                             ? 'bg-green-100 text-green-700 border-green-200'
                             : 'bg-red-100 text-red-700 border-red-200'
                        }`}>
                          {currentVote}
                        </span>
                      </div>
                    );
                  })()}
                </div>
                
                <div className="flex items-center gap-2 self-start sm:self-center">
                  <label className="font-mono text-xs text-slate-500 uppercase tracking-widest whitespace-nowrap">Pilih Tree:</label>
                  <select 
                    value={selectedTreeId} 
                    onChange={(e) => fetchTreeData(parseInt(e.target.value))}
                    className="border border-slate-300 font-mono text-sm p-1.5 outline-none focus:border-blue-500 bg-white min-w-[120px]"
                  >
                    {Array.from({ length: sessionData.n_trees || 0 }).map((_, i) => (
                      <option key={i} value={i}>Tree #{i + 1}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Canvas */}
              {treeData.isLoading ? (
                <div className="flex-grow flex items-center justify-center">
                  <p className="font-mono text-sm text-slate-400 animate-pulse uppercase tracking-widest">Memuat Node...</p>
                </div>
              ) : treeData.error ? (
                <div className="flex-grow flex items-center justify-center text-red-500 font-mono text-sm">
                  {treeData.error}
                </div>
              ) : (
                <div className="flex-grow">
                  <TreeVisualizer 
                    initialNodes={treeData.nodes} 
                    initialEdges={treeData.edges} 
                    onNodeClick={handleNodeClick}
                  />
                </div>
              )}

              {/* Node Details Panel */}
              {selectedNode && (
                <div className="absolute top-16 right-4 w-[700px] bg-white border border-slate-200 shadow-xl z-20 flex flex-col max-h-[calc(100%-80px)] overflow-hidden">
                  <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
                    <h4 className="font-display text-sm font-bold uppercase tracking-widest text-blue-600">
                      Proses Split Node
                    </h4>
                    <button onClick={() => setSelectedNode(null)} className="text-slate-400 hover:text-red-500">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                  </div>
                  <div className="p-4 overflow-y-auto space-y-5">
                    {/* General Node Info */}
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-1">Type</p>
                        <p className="font-mono text-sm text-slate-800">{selectedNode.type === 'leaf' ? 'Leaf Node (Hasil)' : 'Decision Node (Cabang)'}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-1">Samples</p>
                        <p className="font-mono text-xl font-bold text-slate-700">{selectedNode.n_samples}</p>
                      </div>
                    </div>

                    {/* Gini Impurity Formula */}
                    <div className="bg-slate-50 border border-slate-200 p-3">
                      <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-200 pb-1">
                        Kalkulasi Gini Impurity Node
                      </p>
                      <p className="font-mono text-xs text-slate-600 mb-2">
                        Formula: <span className="font-bold">Gini = 1 - Σ(p_i)²</span>
                      </p>
                      {selectedNode.gini_detail && (
                        <>
                          <div className="space-y-1 mb-3">
                            {selectedNode.gini_detail.class_breakdown?.map(c => (
                              <div key={c.class} className="flex justify-between font-mono text-[10px]">
                                <span className="text-slate-500 uppercase">{c.class}</span>
                                <span className="text-slate-700">({c.count}/{selectedNode.n_samples})² = {c.prob_sq}</span>
                              </div>
                            ))}
                          </div>
                          <div className="pt-2 border-t border-slate-200 font-mono text-xs">
                            <span className="text-slate-600">Gini = 1 - {selectedNode.gini_detail.sum_sq} = </span>
                            <span className="font-bold text-blue-600">{selectedNode.gini}</span>
                          </div>
                        </>
                      )}
                    </div>

                    {selectedNode.type === 'decision' && selectedNode.evaluated_features && (
                      <div className="mt-6 border-t border-slate-200 pt-4 space-y-6">
                        {/* STEP 1: EVALUASI KANDIDAT FITUR */}
                        <div>
                          <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest mb-3">
                            1. Evaluasi Kandidat Fitur (m_features = {selectedNode.m_features_evaluated})
                          </p>
                          <div className="border border-slate-200 overflow-x-auto rounded">
                            <table className="w-full text-left border-collapse text-center">
                              <thead>
                                <tr className="bg-slate-100 font-mono text-[9px] uppercase tracking-widest text-slate-500 border-b border-slate-200">
                                  <th className="p-2 border-r border-slate-200 align-middle">Atribut</th>
                                  <th className="p-2 border-r border-slate-200 align-middle">Kondisi<br/>Split</th>
                                  <th className="p-2 border-r border-slate-200 align-middle">Jumlah</th>
                                  {selectedNode.gini_detail?.class_breakdown?.map(c => (
                                    <th key={c.class} className="p-2 border-r border-slate-200 align-middle" title={c.class}>
                                      {c.class.substring(0, 3)}..
                                    </th>
                                  ))}
                                  <th className="p-2 align-middle">Gini Node</th>
                                </tr>
                              </thead>
                              <tbody className="font-mono text-[10px]">
                                {/* Row Total (Parent) */}
                                <tr className="border-b border-slate-200 bg-slate-50 font-bold">
                                  <td className="p-2 border-r border-slate-200">Total (Parent)</td>
                                  <td className="p-2 border-r border-slate-200">-</td>
                                  <td className="p-2 border-r border-slate-200">{selectedNode.n_samples}</td>
                                  {selectedNode.gini_detail?.class_breakdown?.map(c => (
                                    <td key={c.class} className="p-2 border-r border-slate-200 text-slate-500">{c.count}</td>
                                  ))}
                                  <td className="p-2">{selectedNode.gini}</td>
                                </tr>
                                
                                {/* Evaluated Features Rows */}
                                {selectedNode.evaluated_features.map((ef, idx) => (
                                  <React.Fragment key={idx}>
                                    <tr className={`border-b border-slate-100 ${ef.is_best ? 'bg-blue-50/30' : 'bg-white'}`}>
                                      <td rowSpan={2} className={`p-2 border-r border-slate-200 align-middle font-bold ${ef.is_best ? 'text-blue-600' : 'text-slate-600'}`}>
                                        <div className="flex flex-col items-center justify-center gap-1">
                                          <span className="text-center">{ef.feature_name}</span>
                                        </div>
                                      </td>
                                      <td className="p-2 border-r border-slate-200 border-b border-slate-100">0 (TIDAK)</td>
                                      <td className="p-2 border-r border-slate-200 border-b border-slate-100">{ef.n_left}</td>
                                      {selectedNode.gini_detail?.class_breakdown?.map(c => (
                                        <td key={c.class} className="p-2 border-r border-slate-200 border-b border-slate-100">
                                          {ef.class_counts_left?.[c.class] || 0}
                                        </td>
                                      ))}
                                      <td className="p-2 border-b border-slate-100">{ef.gini_left}</td>
                                    </tr>
                                    <tr className={`border-b border-slate-200 ${ef.is_best ? 'bg-blue-50/30' : 'bg-white'}`}>
                                      <td className="p-2 border-r border-slate-200">1 (YA)</td>
                                      <td className="p-2 border-r border-slate-200">{ef.n_right}</td>
                                      {selectedNode.gini_detail?.class_breakdown?.map(c => (
                                        <td key={c.class} className="p-2 border-r border-slate-200">
                                          {ef.class_counts_right?.[c.class] || 0}
                                        </td>
                                      ))}
                                      <td className="p-2">{ef.gini_right}</td>
                                    </tr>
                                  </React.Fragment>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* STEP 2: WEIGHTED GINI */}
                        <div>
                          <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest mb-2">
                            2. Weighted Feature Gini
                          </p>
                          <div className="bg-slate-50 border border-slate-200 p-3 mb-3 rounded">
                            <p className="font-mono text-xs text-slate-700">
                              <span className="font-bold text-slate-500">Formula:</span> Gini(A) = (N_left / N_parent) * Gini_left + (N_right / N_parent) * Gini_right
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            {selectedNode.evaluated_features.map((ef, idx) => (
                              <div key={idx} className={`border border-slate-200 p-3 rounded ${ef.is_best ? 'bg-blue-50/30 border-blue-200' : 'bg-white'}`}>
                                <p className="font-display font-bold text-xs text-slate-700 mb-2">{ef.feature_name}</p>
                                {ef.skipped ? (
                                  <p className="font-mono text-xs text-slate-500">Skipped (No variance)</p>
                                ) : (
                                  <p className="font-mono text-xs text-slate-800">
                                    Gini = <span className="font-bold">{ef.weighted_gini}</span>
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* STEP 3: GINI GAIN */}
                        <div>
                          <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest mb-2">
                            3. Feature Gini Gain
                          </p>
                          <div className="bg-slate-50 border border-slate-200 p-3 mb-3 rounded">
                            <p className="font-mono text-xs text-slate-700">
                              <span className="font-bold text-slate-500">Formula:</span> Gain(S, A) = Gini(Node) - Gini(A)
                            </p>
                          </div>
                          <div className="space-y-2">
                            {selectedNode.evaluated_features.map((ef, idx) => (
                              <div key={idx} className={`flex justify-between items-center border border-slate-200 p-3 rounded ${ef.is_best ? 'bg-blue-50/30 border-blue-200' : 'bg-white'}`}>
                                <span className="font-display font-bold text-xs text-slate-700">{ef.feature_name}</span>
                                {ef.skipped ? (
                                  <span className="font-mono text-xs text-slate-500">-</span>
                                ) : (
                                  <span className="font-mono text-xs text-slate-600">
                                    {selectedNode.gini} - {ef.weighted_gini} = <span className="font-bold text-blue-600 px-2 py-1 bg-blue-100 rounded ml-2">Gain: {ef.gini_gain}</span>
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* STEP 4: FEATURE SELECTION DECISION */}
                        <div>
                          <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest mb-2">
                            4. Feature Selection Decision
                          </p>
                          <div className="bg-blue-50 border border-blue-200 p-4 rounded text-center">
                            {(() => {
                              const bestFeature = selectedNode.evaluated_features.find(ef => ef.is_best);
                              if (bestFeature) {
                                return (
                                  <p className="font-mono text-xs text-slate-700 leading-relaxed">
                                    Atribut <span className="font-bold text-blue-700">{bestFeature.feature_name}</span> menghasilkan Gini Gain tertinggi (<span className="font-bold text-blue-700">{bestFeature.gini_gain}</span>).<br/>
                                    Oleh karena itu, atribut ini dipilih sebagai pemisah (node) optimal untuk subset data ini.
                                  </p>
                                );
                              }
                              return <p className="font-mono text-xs text-slate-700">Tidak ada fitur yang valid untuk dipisah.</p>;
                            })()}
                          </div>
                        </div>

                      </div>
                    )}
                    
                    {selectedNode.type === 'leaf' && (
                      <div className="bg-green-50 border border-green-200 p-3 text-center">
                        <p className="font-mono text-[10px] text-green-600 uppercase tracking-widest mb-1">Keputusan Akhir Node</p>
                        <p className="font-display text-sm font-bold text-green-700 uppercase">{selectedNode.label}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
          </div>
        </div>
        </div>
      )}
    </AppLayout>
  );
};

export default IdentifyDetail;
