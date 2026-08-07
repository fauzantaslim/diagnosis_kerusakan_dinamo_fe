import React, { useState } from 'react';

const Input = ({ name, label, type = 'text', required = true, value, onChange, step, min, max, ...props }) => {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && show ? 'text' : type;

  return (
    <div className="relative group">
      <label
        htmlFor={name}
        className="block text-xs font-mono text-blue-600/70 uppercase tracking-widest mb-1 transition-colors group-focus-within:text-blue-600"
      >
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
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
