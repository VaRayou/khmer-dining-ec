import React from 'react';

function DataTable({
  columns = [],
  data = [],
  searchTerm = '',
  onSearchChange,
  searchPlaceholder = 'Search records...',
  actionButton = null,
  filters = null,
  emptyMessage = 'No records found.',
  currentPage = 1,
  pageSize = 10,
  onPageChange,
  totalItems,
}) {
  const totalPages = Math.ceil((totalItems || data.length) / pageSize);

  return (
    <div className="admin-data-card">
      {/* Table toolbar */}
      <div className="table-toolbar">
        <div className="toolbar-left">
          {onSearchChange && (
            <div className="table-search-box">
              <i className="fa fa-search"></i>
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                className="form-control"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="clear-btn"
                  onClick={() => onSearchChange('')}
                >
                  &times;
                </button>
              )}
            </div>
          )}
          {filters}
        </div>
        <div className="toolbar-right">{actionButton}</div>
      </div>

      {/* Table container */}
      <div className="table-responsive">
        <table className="table admin-table table-hover">
          <thead>
            <tr>
              {columns.map((col, index) => (
                <th key={col.key || index} style={{ width: col.width || 'auto' }}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center empty-table-td">
                  <i className="fa fa-folder-open-o fa-2x" style={{ color: '#ccc', marginBottom: '8px' }}></i>
                  <p>{emptyMessage}</p>
                </td>
              </tr>
            ) : (
              data.map((row, rowIndex) => (
                <tr key={row.id || rowIndex}>
                  {columns.map((col, colIndex) => (
                    <td key={col.key || colIndex}>
                      {col.render ? col.render(row, rowIndex) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Table Pagination / Footer */}
      {totalPages > 1 && (
        <div className="table-pagination-footer">
          <div className="pagination-info">
            Showing Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
          </div>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn-page"
              disabled={currentPage <= 1}
              onClick={() => onPageChange && onPageChange(currentPage - 1)}
            >
              <i className="fa fa-angle-left"></i> Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                className={`btn-page-number ${page === currentPage ? 'active' : ''}`}
                onClick={() => onPageChange && onPageChange(page)}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              className="btn-page"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange && onPageChange(currentPage + 1)}
            >
              Next <i className="fa fa-angle-right"></i>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;

