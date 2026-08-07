import React from 'react';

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
