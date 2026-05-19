import { useState, useEffect } from 'react';
import useSocket from './hooks/useSocket';
import { ordersAPI, auditAPI } from './services/api';
import MarketTicker from './components/MarketTicker';
import MetricsBar from './components/MetricsBar';
import OrdersTable from './components/OrdersTable';
import EventFeed from './components/EventFeed';
import OrderModal from './components/OrderModal';
import AuditTrail from './components/AuditTrail';

export default function App() {
  const { connected, events, metrics, marketTicks, orderEvent, clearOrderEvent } = useSocket();
  const [modalOpen, setModalOpen] = useState(false);
  const [editOrder, setEditOrder] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [showAudit, setShowAudit] = useState(true);

  useEffect(() => {
    auditAPI.getAll()
      .then((res) => setAuditLogs(res.data.data || []))
      .catch(() => { });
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
    <div className="app-wrapper">
      {/* ── Navbar ─────────────────────────────────────── */}
      <header className="navbar">
        <div className="nav-left">
          <a className="nav-brand" href="#">
            <div className="brand-icon">⚡</div>
            <div>
              <div className="brand-name">TradeFlow Engine</div>
              <div className="brand-tagline">Event-Driven Order Infrastructure</div>
            </div>
          </a>
          <nav>
            <ul className="nav-links">
              <li><a href="#">Dashboard</a></li>
              <li><a href="#">Orders</a></li>
              <li><a href="#">Audit Trail</a></li>
              <li><a href="#">API Docs</a></li>
            </ul>
          </nav>
        </div>
        <div className="nav-right">
          <span className={`live-badge ${connected ? '' : 'offline'}`}>
            <span className="live-dot" />
            {connected ? 'LIVE' : 'OFFLINE'}
          </span>
          <span className="nav-stat">👥 {metrics.connectedClients || 0} clients</span>
          <span className="nav-stat">📡 {events.length} events</span>
        </div>
      </header>

      {/* ── Market Ticker ───────────────────────────────── */}
      <MarketTicker ticks={marketTicks} />

      {/* ── Page Body ───────────────────────────────────── */}
      <main className="page-body">

        {/* Metrics Row */}
        <MetricsBar metrics={metrics} connected={connected} />

        {/* Main Grid: Orders + Event Feed */}
        <div className="dashboard-grid">
          {/* Left: Orders */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">
                <span className="card-title-icon">📊</span>
                Live Orders
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="card-count">{/* updated by table */}</span>
                <button className="btn btn-primary btn-sm" onClick={handleNewOrder}>
                  + New Order
                </button>
              </div>
            </div>
            <OrdersTable
              orderEvent={orderEvent}
              clearOrderEvent={clearOrderEvent}
              onEdit={handleEdit}
            />
          </div>

          {/* Right: Event Feed */}
          <div className="card" style={{ position: 'sticky', top: 80 }}>
            <div className="card-header">
              <span className="card-title">
                <span className="card-title-icon">📋</span>
                Live Event Feed
              </span>
              <span className="card-count">{events.length} events</span>
            </div>
            <EventFeed events={events} />
          </div>
        </div>

        {/* Audit Trail */}
        <AuditTrail
          logs={auditLogs}
          visible={showAudit}
          onToggle={() => setShowAudit(!showAudit)}
        />

      </main>

      {/* ── Footer ─────────────────────────────────────── */}
      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <div className="footer-brand">
              <div className="brand-icon" style={{ width: 30, height: 30, fontSize: 14 }}>⚡</div>
              <span className="footer-brand-name">TradeFlow Engine</span>
            </div>
            <p className="footer-desc">
              Real-time event-driven trading order infrastructure simulator.
              Built on PostgreSQL LISTEN/NOTIFY + Socket.IO to propagate
              database events instantly — without polling.
            </p>
          </div>
          <div className="footer-links">
            <div className="footer-col">
              <h4>Architecture</h4>
              <ul>
                <li><a href="#">PostgreSQL Triggers</a></li>
                <li><a href="#">LISTEN / NOTIFY</a></li>
                <li><a href="#">Socket.IO Events</a></li>
                <li><a href="#">Audit Trail</a></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>API</h4>
              <ul>
                <li><a href="#">GET /api/orders</a></li>
                <li><a href="#">POST /api/orders</a></li>
                <li><a href="#">GET /audit-logs</a></li>
                <li><a href="#">GET /health</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span className="footer-copy">
            © 2026 TradeFlow Engine — Built for APT Internship Assignment · Atypical Technologies Pvt. Ltd.
          </span>
          <div className="footer-badges">
            <span className="footer-badge">Node.js</span>
            <span className="footer-badge">PostgreSQL</span>
            <span className="footer-badge">Socket.IO</span>
            <span className="footer-badge">SEBI-Aligned</span>
          </div>
        </div>
      </footer>

      {/* ── Order Modal ─────────────────────────────────── */}
      <OrderModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditOrder(null); }}
        onSubmit={handleSubmit}
        editOrder={editOrder}
      />
    </div>
  );
}