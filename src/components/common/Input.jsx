import React from 'react';

function Input({
  label,
  id,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  required = false,
  icon = null,
  disabled = false,
  className = '',
  rows,
  ...props
}) {
  const inputId = id || name;

  return (
    <div className={`form-group eshop-input-group ${error ? 'has-error' : ''} ${className}`}>
      {label && (
        <label htmlFor={inputId} className="eshop-label">
          {label} {required && <span className="text-danger">*</span>}
        </label>
      )}
      <div className="input-wrapper">
        {icon && <i className={`fa ${icon} input-icon`}></i>}
        {rows ? (
          <textarea
            id={inputId}
            name={name}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            disabled={disabled}
            rows={rows}
            className={`form-control eshop-input ${icon ? 'has-icon' : ''}`}
            {...props}
          />
        ) : (
          <input
            id={inputId}
            name={name}
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            disabled={disabled}
            className={`form-control eshop-input ${icon ? 'has-icon' : ''}`}
            {...props}
          />
        )}
      </div>
      {error && <small className="error-text text-danger">{error}</small>}
    </div>
  );
}

export default Input;

