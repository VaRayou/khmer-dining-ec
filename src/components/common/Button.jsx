import React from 'react';

function Button({
  children,
  type = 'button',
  variant = 'primary', // 'primary', 'default', 'danger', 'success', 'outline'
  size = 'md', // 'sm', 'md', 'lg'
  loading = false,
  disabled = false,
  icon = null,
  onClick,
  className = '',
  ...props
}) {
  const getVariantClass = () => {
    switch (variant) {
      case 'primary':
        return 'btn-eshop-primary';
      case 'danger':
        return 'btn-eshop-danger';
      case 'success':
        return 'btn-eshop-success';
      case 'outline':
        return 'btn-eshop-outline';
      case 'default':
      default:
        return 'btn-eshop-default';
    }
  };

  const getSizeClass = () => {
    if (size === 'sm') return 'btn-sm';
    if (size === 'lg') return 'btn-lg';
    return '';
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`btn-eshop ${getVariantClass()} ${getSizeClass()} ${className}`}
      {...props}
    >
      {loading ? (
        <span>
          <i className="fa fa-spinner fa-spin" style={{ marginRight: '6px' }}></i>
          Processing...
        </span>
      ) : (
        <>
          {icon && <i className={`fa ${icon}`} style={{ marginRight: '6px' }}></i>}
          {children}
        </>
      )}
    </button>
  );
}

export default Button;

