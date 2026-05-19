export default function MetricsBar({ metrics, connected }) {
  const formatUptime = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    return `${h}h ${m}m ${sec}s`;
  };

  return (
    <div className="metrics-strip">
      <div className="metric-card">
        <div className="metric-icon-wrap blue">👥</div>
        <div>
          <div className="metric-label">Connected Clients</div>
          <div className="metric-value">{metrics.connectedClients || 0}</div>
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-icon-wrap accent">📡</div>
        <div>
          <div className="metric-label">Total Events</div>
          <div className="metric-value">{metrics.totalEvents || 0}</div>
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-icon-wrap amber">⏱️</div>
        <div>
          <div className="metric-label">Server Uptime</div>
          <div className="metric-value" style={{ fontSize: 16 }}>
            {formatUptime(metrics.uptime || 0)}
          </div>
        </div>
      </div>

      <div className="metric-card">
        <div className={`metric-icon-wrap ${connected ? 'green' : ''}`}
          style={!connected ? { background: '#FEE2E2' } : {}}>
          {connected ? '🟢' : '🔴'}
        </div>
        <div>
          <div className="metric-label">WebSocket</div>
          <div className="metric-value" style={{ fontSize: 15 }}>
            <span style={{ color: connected ? 'var(--green)' : 'var(--red)' }}>
              {connected ? 'Connected' : 'Reconnecting...'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}