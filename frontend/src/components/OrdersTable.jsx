import { useState, useEffect, useRef } from 'react';
import StatusBadge from './StatusBadge';
import { ordersAPI } from '../services/api';

export default function OrdersTable({ orderEvent, clearOrderEvent, onEdit }) {
  const [orders, setOrders] = useState([]);
  const [flashMap, setFlashMap] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ordersAPI.getAll()
      .then((res) => { setOrders(res.data.data || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!orderEvent) return;
    const { operation, data } = orderEvent;

    if (operation === 'INSERT') {
      setOrders((prev) => [data, ...prev.filter((o) => o.id !== data.id)]);
      flash(data.id, 'row-flash-insert');
    } else if (operation === 'UPDATE') {
      setOrders((prev) => prev.map((o) => (o.id === data.id ? data : o)));
      flash(data.id, 'row-flash-update');
    } else if (operation === 'DELETE') {
      flash(data.id, 'row-flash-delete');
      setTimeout(() => {
        setOrders((prev) => prev.filter((o) => o.id !== data.id));
      }, 800);
    }

    clearOrderEvent();
  }, [orderEvent, clearOrderEvent]);

  const flash = (id, cls) => {
    setFlashMap((p) => ({ ...p, [id]: cls }));
    setTimeout(() => {
      setFlashMap((p) => { const n = { ...p }; delete n[id]; return n; });
    }, 1200);
  };

  const handleDelete = async (id) => {
    try { await ordersAPI.delete(id); } catch (err) { console.error(err); }
  };

  if (loading) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">⏳</div>
        <div className="empty-state-text">Loading orders...</div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📭</div>
        <div className="empty-state-text">No orders yet</div>
        <div className="empty-state-sub">Click "+ New Order" to place your first order</div>
      </div>
    );
  }

  return (
    <div className="orders-scroll">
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
              <td><span className="order-id">#{order.id}</span></td>
              <td><span className="order-symbol">{order.symbol}</span></td>
              <td style={{ color: 'var(--text-primary)' }}>{order.customer_name}</td>
              <td style={{ fontFamily: 'var(--font-mono)' }}>{order.quantity}</td>
              <td>
                <span className="order-price">
                  ₹{Number(order.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </td>
              <td><StatusBadge status={order.status} /></td>
              <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                {new Date(order.updated_at).toLocaleTimeString('en-IN', { hour12: false })}
              </td>
              <td>
                <div className="col-actions">
                  <button className="action-btn" onClick={() => onEdit(order)} title="Edit order">
                    ✏️
                  </button>
                  <button className="action-btn danger" onClick={() => handleDelete(order.id)} title="Delete order">
                    🗑️
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}