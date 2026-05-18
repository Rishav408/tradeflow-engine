export default function MetricsBar({ metrics, connected }) {
  const formatUptime = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    return `${h}h ${m}m ${sec}s`;
  };

  return (
    <div className="metrics-bar">
      <div className="metric-item">
        <span className="metric-icon">👥</span>
        <div>
          <div className="metric-label">Clients</div>
          <div className="metric-value">{metrics.connectedClients || 0}</div>
        </div>
      </div>
      <div className="metric-item">
        <span className="metric-icon">📡</span>
        <div>
          <div className="metric-label">Events</div>
          <div className="metric-value">{metrics.totalEvents || 0}</div>
        </div>
      </div>
      <div className="metric-item">
        <span className="metric-icon">⏱️</span>
        <div>
          <div className="metric-label">Uptime</div>
          <div className="metric-value">{formatUptime(metrics.uptime || 0)}</div>
        </div>
      </div>
      <div className="metric-item">
        <span className="metric-icon">{connected ? '🟢' : '🔴'}</span>
        <div>
          <div className="metric-label">Socket</div>
          <div className="metric-value">{connected ? 'Connected' : 'Disconnected'}</div>
        </div>
      </div>
    </div>
  );
}
