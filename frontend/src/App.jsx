import { useState, useEffect } from 'react';
import useSocket from './hooks/useSocket';
import { ordersAPI, auditAPI } from './services/api';
import MarketTicker from './components/MarketTicker';
import MetricsBar from './components/MetricsBar';
import OrdersTable from './components/OrdersTable';
import EventFeed from './components/EventFeed';
import OrderModal from './components/OrderModal';
import StatusBadge from './components/StatusBadge';

export default function App() {
  const { connected, events, metrics, marketTicks, orderEvent, clearOrderEvent } = useSocket();
  const [modalOpen, setModalOpen] = useState(false);
  const [editOrder, setEditOrder] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [showAudit, setShowAudit] = useState(true);

  // Fetch audit logs on mount and when events change
  useEffect(() => {
    auditAPI.getAll()
      .then((res) => setAuditLogs(res.data.data || []))
      .catch(() => {});
  }, [events.length]);

  const handleNewOrder = () => { setEditOrder(null); setModalOpen(true); };
  const handleEdit = (order) => { setEditOrder(order); setModalOpen(true); };

  const handleSubmit = async (formData) => {
    try {
      if (editOrder) {
        await ordersAPI.update(editOrder.id, formData);
      } else {
        await ordersAPI.create(formData);
      }
      setModalOpen(false);
      setEditOrder(null);
    } catch (err) {
      console.error('Order submit error:', err);
    }
  };

  return (
    <div className="app-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <div className="logo-icon">⚡</div>
          TradeFlow Engine
        </div>
        <div className="navbar-status">
          <div className="status-indicator">
            <span className={`live-dot ${connected ? '' : 'disconnected'}`} />
            {connected ? 'LIVE' : 'OFFLINE'}
          </div>
          <div className="status-indicator">👥 {metrics.connectedClients || 0} clients</div>
          <div className="status-indicator">↑ {events.length} events</div>
        </div>
      </nav>

      {/* Market Ticker */}
      <MarketTicker ticks={marketTicks} />

      {/* Metrics Bar */}
      <MetricsBar metrics={metrics} connected={connected} />

      {/* Main Content: Orders + Events */}
      <div className="main-content">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div />
            <button className="btn btn-primary btn-new-order" onClick={handleNewOrder}>+ New Order</button>
          </div>
          <OrdersTable orderEvent={orderEvent} clearOrderEvent={clearOrderEvent} onEdit={handleEdit} />
        </div>
        <EventFeed events={events} />
      </div>

      {/* Audit Trail */}
      <div className="audit-section">
        <div className="card">
          <div className="card-header">
            <h2>🔍 Audit Trail</h2>
            <button className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => setShowAudit(!showAudit)}>
              {showAudit ? 'Hide' : 'Show'}
            </button>
          </div>
          {showAudit && (
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {auditLogs.length === 0 ? (
                <div className="empty-state">No audit entries yet</div>
              ) : (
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
                    {auditLogs.slice(0, 50).map((log) => (
                      <tr key={log.id}>
                        <td>#{log.order_id || '—'}</td>
                        <td><span className={`event-op ${log.operation}`}>{log.operation}</span></td>
                        <td>{log.old_data?.status ? <StatusBadge status={log.old_data.status} /> : '—'}</td>
                        <td>{log.new_data?.status ? <StatusBadge status={log.new_data.status} /> : '—'}</td>
                        <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {new Date(log.changed_at).toLocaleString('en-IN', { hour12: false })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Order Modal */}
      <OrderModal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditOrder(null); }} onSubmit={handleSubmit} editOrder={editOrder} />
    </div>
  );
}
