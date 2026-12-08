import React, { useEffect } from 'react';

function Modal({ isOpen, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidth = size === 'lg' ? '750px' : size === 'sm' ? '400px' : '550px';

  return (
    <div className="eshop-modal-backdrop" onClick={onClose}>
      <div
        className="eshop-modal-dialog"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="eshop-modal-header">
          <h4 className="eshop-modal-title">{title}</h4>
          <button type="button" className="eshop-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="eshop-modal-body">{children}</div>
        {footer && <div className="eshop-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export default Modal;

