import React from 'react';

/**
 * @fileoverview Komponen tombol (Button) yang dapat digunakan kembali dengan dukungan
 * loading state, spinner animasi, dan ikon SVG opsional.
 * @module components/ui/Button
 */

/**
 * Komponen Button yang dapat dikustomisasi untuk berbagai kebutuhan aksi di UI.
 *
 * Tombol ini mendukung:
 * - Loading state (menonaktifkan tombol dan menampilkan spinner opsional)
 * - Injeksi ikon SVG melalui string HTML
 * - Penyesuaian className tambahan
 *
 * @component
 * @param {object}  props                   - Props komponen.
 * @param {React.ReactNode} props.children  - Konten teks atau elemen di dalam tombol.
 * @param {'button'|'submit'|'reset'} [props.type='submit'] - Tipe native HTML button.
 * @param {string}  [props.className='']    - Kelas Tailwind/CSS tambahan untuk kustomisasi gaya.
 * @param {string}  [props.id]              - ID unik untuk elemen tombol (berguna untuk testing/accessibility).
 * @param {boolean} [props.showSpinner=false] - Jika `true`, spinner ditampilkan saat `isLoading` aktif.
 * @param {boolean} [props.isLoading=false] - Jika `true`, tombol dinonaktifkan dan spinner (jika `showSpinner`) ditampilkan.
 * @param {string}  [props.iconSvg]         - String HTML SVG yang dirender sebagai ikon di sisi kiri konten.
 * @param {...*}    props                   - Props HTML button lainnya (misalnya `onClick`, `disabled`).
 * @returns {JSX.Element} Elemen `<button>` yang telah diberi gaya.
 *
 * @example
 * // Tombol submit standar
 * <Button type="submit">Simpan</Button>
 *
 * @example
 * // Tombol dengan loading state dan spinner
 * <Button isLoading={isSubmitting} showSpinner={true}>
 *   {isSubmitting ? 'Menyimpan...' : 'Simpan'}
 * </Button>
 */
const Button = ({ children, type = 'submit', className = '', id, showSpinner = false, isLoading = false, iconSvg, ...props }) => {
  return (
    <button
      type={type}
      id={id}
      disabled={isLoading || props.disabled}
      className={`w-full relative group bg-blue-600 text-white font-display font-bold uppercase tracking-[0.15em] py-4 px-8 overflow-hidden transition-all duration-300 hover:bg-white hover:text-blue-600 flex items-center justify-center gap-3 text-sm md:text-base disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      <span className="flex items-center gap-2 relative z-10">
        {iconSvg && <span dangerouslySetInnerHTML={{ __html: iconSvg }} />}
        {children}
      </span>
      
      {showSpinner && isLoading && (
        <svg className="animate-spin w-5 h-5 relative z-10" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
        </svg>
      )}
      <div className="absolute inset-0 w-full h-full bg-white opacity-0 group-hover:opacity-20 transition-opacity pointer-events-none"></div>
    </button>
  );
};

export default Button;
