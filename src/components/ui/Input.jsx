import React, { useState } from 'react';

/**
 * @fileoverview Komponen input form (Input) yang dapat digunakan kembali dengan
 * label terintegrasi, dekorasi visual focus, dan dukungan toggle visibilitas password.
 * @module components/ui/Input
 */

/**
 * Komponen Input yang dapat dikustomisasi untuk berbagai jenis field form.
 *
 * Fitur utama:
 * - Label yang terintegrasi di atas field
 * - Dekorasi sudut (corner lines) yang muncul saat field difokus
 * - Toggle tampilkan/sembunyikan password (otomatis aktif untuk `type="password"`)
 * - Dukungan semua atribut native HTML input
 *
 * @component
 * @param {object}  props               - Props komponen.
 * @param {string}  props.name          - Nama field (juga digunakan sebagai `id` dan `htmlFor` label).
 * @param {string}  props.label         - Teks label yang ditampilkan di atas input.
 * @param {string}  [props.type='text'] - Tipe native HTML input. Gunakan `'password'` untuk mengaktifkan toggle.
 * @param {boolean} [props.required=true] - Jika `true`, menampilkan tanda asterisk (*) merah pada label.
 * @param {string|number} props.value   - Nilai terkontrol (controlled) dari input.
 * @param {Function} props.onChange     - Handler perubahan nilai input.
 * @param {number|string} [props.step]  - Atribut `step` untuk input numerik.
 * @param {number|string} [props.min]   - Nilai minimum untuk input numerik.
 * @param {number|string} [props.max]   - Nilai maksimum untuk input numerik.
 * @param {...*}    props               - Atribut HTML input lainnya (misalnya `placeholder`, `autoComplete`).
 * @returns {JSX.Element} Kontainer input dengan label dan elemen input yang diberi gaya.
 *
 * @example
 * // Input teks biasa
 * <Input name="username" label="Username" value={val} onChange={handleChange} />
 *
 * @example
 * // Input password dengan toggle visibilitas
 * <Input name="password" label="Password" type="password" value={val} onChange={handleChange} />
 *
 * @example
 * // Input numerik dengan batas nilai
 * <Input name="daya" label="Daya (HP)" type="number" min="0" step="0.5"
 *   value={val} onChange={handleChange} required={false} />
 */
const Input = ({ name, label, type = 'text', required = true, tooltip, value, onChange, step, min, max, ...props }) => {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && show ? 'text' : type;

  return (
    <div className="relative group">
      <div className="flex items-center gap-2 mb-1">
        <label
          htmlFor={name}
          className="block text-xs font-mono text-blue-600/70 uppercase tracking-widest transition-colors group-focus-within:text-blue-600"
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
        
        {/* Tooltip Icon */}
        {tooltip && (
          <div className="relative group/tooltip flex items-center">
            <svg className="w-3.5 h-3.5 text-slate-400 hover:text-blue-600 cursor-help transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/tooltip:block w-48 p-2 bg-slate-800 text-white text-[10px] font-sans rounded shadow-lg z-50 text-center pointer-events-none before:content-[''] before:absolute before:top-full before:left-1/2 before:-translate-x-1/2 before:border-4 before:border-transparent before:border-t-slate-800">
              {tooltip}
            </div>
          </div>
        )}
      </div>

      <div className="relative">
        {/* Decorator corner lines */}
        <div className="absolute -top-[1px] -left-[1px] w-2 h-2 border-t border-l border-blue-600 opacity-0 group-focus-within:opacity-100 transition-opacity z-10 pointer-events-none"></div>
        <div className="absolute -bottom-[1px] -right-[1px] w-2 h-2 border-b border-r border-blue-600 opacity-0 group-focus-within:opacity-100 transition-opacity z-10 pointer-events-none"></div>

        <input
          id={name}
          name={name}
          type={inputType}
          required={required}
          value={value}
          onChange={onChange}
          step={step}
          min={min}
          max={max}
          className={`w-full px-4 py-3 bg-white border border-slate-200/50 text-slate-800 focus:outline-none focus:border-blue-600/50 focus:bg-white transition-all font-mono placeholder:text-slate-400 ${isPassword ? 'pr-12' : ''}`}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 transition-colors focus:outline-none z-20"
          >
            {!show ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default Input;
