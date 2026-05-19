import StatusBadge from './StatusBadge';

export default function AuditTrail({ logs, visible, onToggle }) {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">
          <span className="card-title-icon">🔍</span>
          Audit Trail
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="card-count">{logs.length} entries</span>
          <button className="btn btn-outline btn-sm" onClick={onToggle}>
            {visible ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>
      {visible && (
        logs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-text">No audit entries yet</div>
          </div>
        ) : (
          <div className="audit-scroll">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Operation</th>
                  <th>Old Status</th>
                  <th>New Status</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 50).map((log) => (
                  <tr key={log.id}>
                    <td>#{log.order_id || '—'}</td>
                    <td>
                      <span className={`op-badge ${log.operation}`}>{log.operation}</span>
                    </td>
                    <td>
                      {log.old_data?.status
                        ? <StatusBadge status={log.old_data.status} />
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td>
                      {log.new_data?.status
                        ? <StatusBadge status={log.new_data.status} />
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {new Date(log.changed_at).toLocaleString('en-IN', { hour12: false })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}