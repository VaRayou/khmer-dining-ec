import React from 'react';

function Loader({ text = 'Loading...', fullPage = false }) {
  if (fullPage) {
    return (
      <div className="loader-fullpage">
        <div className="loader-spinner">
          <i className="fa fa-spinner fa-spin fa-3x" style={{ color: '#FE980F' }}></i>
          <p style={{ marginTop: '15px', color: '#696763', fontWeight: '500' }}>{text}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="loader-inline text-center" style={{ padding: '30px 0' }}>
      <i className="fa fa-spinner fa-spin fa-2x" style={{ color: '#FE980F' }}></i>
      <p style={{ marginTop: '10px', color: '#696763', fontSize: '14px' }}>{text}</p>
    </div>
  );
}

export default Loader;

