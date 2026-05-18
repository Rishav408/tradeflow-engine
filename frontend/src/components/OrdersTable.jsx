import { useState, useEffect, useRef } from 'react';
import StatusBadge from './StatusBadge';
import { ordersAPI } from '../services/api';

export default function OrdersTable({ orderEvent, clearOrderEvent, onEdit }) {
  const [orders, setOrders] = useState([]);
  const [flashMap, setFlashMap] = useState({});
  const [loading, setLoading] = useState(true);
  const deletingIds = useRef(new Set());

  // Fetch initial orders
  useEffect(() => {
    ordersAPI.getAll()
      .then((res) => { setOrders(res.data.data || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  // Handle real-time order events from Socket.IO
  useEffect(() => {
    if (!orderEvent) return;
    const { operation, data } = orderEvent;

    if (operation === 'INSERT') {
      setOrders((prev) => [data, ...prev.filter((o) => o.id !== data.id)]);
      setFlashMap((p) => ({ ...p, [data.id]: 'row-flash-insert' }));
    } else if (operation === 'UPDATE') {
      setOrders((prev) => prev.map((o) => (o.id === data.id ? data : o)));
      setFlashMap((p) => ({ ...p, [data.id]: 'row-flash-update' }));
    } else if (operation === 'DELETE') {
      setFlashMap((p) => ({ ...p, [data.id]: 'row-flash-delete' }));
      deletingIds.current.add(data.id);
      setTimeout(() => {
        setOrders((prev) => prev.filter((o) => o.id !== data.id));
        deletingIds.current.delete(data.id);
      }, 800);
    }

    // Clear flash after animation
    setTimeout(() => {
      setFlashMap((p) => { const n = { ...p }; delete n[data.id]; return n; });
    }, 1100);

    clearOrderEvent();
  }, [orderEvent, clearOrderEvent]);

  const handleDelete = async (id) => {
    try { await ordersAPI.delete(id); } catch (err) { console.error(err); }
  };

  if (loading) return <div className="card"><div className="empty-state">Loading orders...</div></div>;

  return (
    <div className="card">
      <div className="card-header">
        <h2>📊 Live Orders</h2>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
          {orders.length} orders
        </span>
      </div>
      <div className="orders-scroll">
        {orders.length === 0 ? (
          <div className="empty-state">No orders yet. Create one!</div>
        ) : (
          <table className="orders-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Symbol</th>
                <th>Customer</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Status</th>
                <th>Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className={flashMap[order.id] || ''}>
                  <td style={{ color: 'var(--text-muted)' }}>#{order.id}</td>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{order.symbol}</td>
                  <td>{order.customer_name}</td>
                  <td>{order.quantity}</td>
                  <td>₹{Number(order.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td><StatusBadge status={order.status} /></td>
                  <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {new Date(order.updated_at).toLocaleTimeString('en-IN', { hour12: false })}
                  </td>
                  <td>
                    <div className="col-actions">
                      <button className="action-btn" onClick={() => onEdit(order)} title="Edit">✏️</button>
                      <button className="action-btn danger" onClick={() => handleDelete(order.id)} title="Delete">🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
