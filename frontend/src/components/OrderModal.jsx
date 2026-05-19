import { useState, useEffect } from 'react';

const SYMBOLS = ['RELIANCE', 'TCS', 'INFY', 'NIFTY50', 'HDFCBANK'];
const STATUSES = ['pending', 'validated', 'executed', 'cancelled', 'rejected'];

export default function OrderModal({ isOpen, onClose, onSubmit, editOrder }) {
  const [form, setForm] = useState({
    customer_name: '',
    symbol: 'RELIANCE',
    product_name: '',
    quantity: 1,
    price: 0,
    status: 'pending',
  });

  useEffect(() => {
    if (editOrder) {
      setForm({
        customer_name: editOrder.customer_name || '',
        symbol: editOrder.symbol || 'RELIANCE',
        product_name: editOrder.product_name || '',
        quantity: editOrder.quantity || 1,
        price: editOrder.price || 0,
        status: editOrder.status || 'pending',
      });
    } else {
      setForm({
        customer_name: '',
        symbol: 'RELIANCE',
        product_name: '',
        quantity: 1,
        price: 0,
        status: 'pending',
      });
    }
  }, [editOrder, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({
      ...p,
      [name]: name === 'quantity' || name === 'price' ? Number(value) : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.customer_name.trim() || !form.symbol) return;
    onSubmit(form);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{editOrder ? `Edit Order #${editOrder.id}` : 'Place New Order'}</h2>
          <button className="modal-close-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body-pad">
            <div className="form-group">
              <label className="form-label">Customer Name</label>
              <input
                className="form-control"
                name="customer_name"
                value={form.customer_name}
                onChange={handleChange}
                placeholder="e.g. Rishav Dalmia"
                required
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Symbol</label>
                <select
                  className="form-control"
                  name="symbol"
                  value={form.symbol}
                  onChange={handleChange}
                >
                  {SYMBOLS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-control"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Product Name</label>
              <input
                className="form-control"
                name="product_name"
                value={form.product_name}
                onChange={handleChange}
                placeholder="e.g. RELIANCE Industries CNC"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Quantity</label>
                <input
                  className="form-control"
                  name="quantity"
                  type="number"
                  min="1"
                  value={form.quantity}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Price (₹)</label>
                <input
                  className="form-control"
                  name="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editOrder ? 'Update Order' : 'Place Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}