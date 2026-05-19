export default function EventFeed({ events }) {
  const formatTime = (d) =>
    new Date(d).toLocaleTimeString('en-IN', { hour12: false });

  const getEventText = ({ operation, data }) => {
    const id = data?.id || '?';
    const sym = data?.symbol || '';
    const status = data?.status || '';
    switch (operation) {
      case 'INSERT': return `Order #${id} created — ${sym}`;
      case 'UPDATE': return `Order #${id} → ${status.toUpperCase()} — ${sym}`;
      case 'DELETE': return `Order #${id} removed — ${sym}`;
      default: return `Order #${id} — ${operation}`;
    }
  };

  if (events.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📭</div>
        <div className="empty-state-text">Waiting for events...</div>
        <div className="empty-state-sub">Create or update an order to see events here</div>
      </div>
    );
  }

  return (
    <div className="event-feed-list">
      {events.map((ev) => (
        <div key={ev.id} className={`event-item ${ev.operation}`}>
          <span className="event-time">{formatTime(ev.timestamp)}</span>
          <div className="event-body">
            <span className={`event-op-tag ${ev.operation}`}>{ev.operation}</span>
            {getEventText(ev)}
          </div>
        </div>
      ))}
    </div>
  );
}