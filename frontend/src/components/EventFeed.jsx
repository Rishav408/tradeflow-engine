export default function EventFeed({ events }) {
  const formatTime = (d) => {
    const date = new Date(d);
    return date.toLocaleTimeString('en-IN', { hour12: false });
  };

  const getEventText = (ev) => {
    const { operation, data } = ev;
    const id = data?.id || '?';
    const symbol = data?.symbol || '';
    const status = data?.status || '';
    switch (operation) {
      case 'INSERT': return `New order #${id} created — ${symbol}`;
      case 'UPDATE': return `Order #${id} → ${status.toUpperCase()} — ${symbol}`;
      case 'DELETE': return `Order #${id} removed — ${symbol}`;
      default: return `Order #${id} — ${operation}`;
    }
  };

  return (
    <div className="card" style={{ height: '100%' }}>
      <div className="card-header">
        <h2>📋 Live Event Feed</h2>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
          {events.length} events
        </span>
      </div>
      <div className="event-feed">
        {events.length === 0 ? (
          <div className="empty-state">Waiting for events...</div>
        ) : (
          events.map((ev) => (
            <div key={ev.id} className={`event-item ${ev.operation}`}>
              <span className="event-time">{formatTime(ev.timestamp)}</span>
              <div className="event-body">
                <span className={`event-op ${ev.operation}`}>{ev.operation}</span>
                {getEventText(ev)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
