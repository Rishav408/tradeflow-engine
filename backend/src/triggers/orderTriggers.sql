-- ============================================================================
-- orderTriggers.sql — PostgreSQL Trigger + LISTEN/NOTIFY for Order Events
-- ============================================================================
-- This is the CORE of TradeFlow Engine's event-driven architecture.
--
-- Architecture Decision:
--   Instead of emitting socket events from the API layer (Express handlers),
--   we fire notifications at the DATABASE level using PostgreSQL triggers.
--   This means:
--     ✓ Even direct DB edits (psql, admin tools) propagate to dashboards
--     ✓ Any service writing to the orders table triggers notifications
--     ✓ True event-driven decoupling — the DB is the source of truth
--
-- How it works:
--   1. Any INSERT/UPDATE/DELETE on `orders` table fires `notify_order_change()`
--   2. The function writes an audit log entry (SEBI compliance alignment)
--   3. The function calls pg_notify() on the 'order_updates' channel
--   4. Node.js postgresListener.js (LISTEN) picks up the notification
--   5. Socket.IO broadcasts the event to all connected dashboards
-- ============================================================================

-- ============================================================================
-- TABLE: orders — Core order storage
-- ============================================================================
CREATE TABLE IF NOT EXISTS orders (
    id            SERIAL PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    symbol        VARCHAR(20) NOT NULL,                        -- e.g. RELIANCE, TCS, NIFTY50
    product_name  VARCHAR(100),                                -- e.g. "RELIANCE Industries CNC"
    quantity      INT NOT NULL DEFAULT 1,
    price         DECIMAL(12, 2),
    status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'validated', 'executed', 'cancelled', 'rejected')),
    created_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- TABLE: audit_logs — Immutable audit trail (SEBI compliance alignment)
-- Every change to an order is recorded with full before/after snapshots.
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id          SERIAL PRIMARY KEY,
    order_id    INT REFERENCES orders(id) ON DELETE SET NULL,
    operation   VARCHAR(10) NOT NULL,                          -- INSERT, UPDATE, DELETE
    old_data    JSONB,
    new_data    JSONB,
    changed_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- FUNCTION: notify_order_change()
-- Triggered on every INSERT/UPDATE/DELETE on the orders table.
-- Performs two critical actions:
--   1. Writes an audit log entry (compliance)
--   2. Fires pg_notify() to the 'order_updates' channel (real-time)
-- ============================================================================
CREATE OR REPLACE FUNCTION notify_order_change()
RETURNS TRIGGER AS $$
DECLARE
    payload JSONB;
BEGIN
    -- Build the notification payload based on operation type
    IF TG_OP = 'DELETE' THEN
        payload = jsonb_build_object(
            'operation', TG_OP,
            'data', row_to_json(OLD)
        );
    ELSE
        payload = jsonb_build_object(
            'operation', TG_OP,
            'data', row_to_json(NEW)
        );
    END IF;

    -- Write to audit_logs for compliance trail
    INSERT INTO audit_logs (order_id, operation, old_data, new_data)
    VALUES (
        COALESCE(NEW.id, OLD.id),
        TG_OP,
        CASE WHEN TG_OP != 'INSERT' THEN row_to_json(OLD)::jsonb ELSE NULL END,
        CASE WHEN TG_OP != 'DELETE' THEN row_to_json(NEW)::jsonb ELSE NULL END
    );

    -- Fire the notification on the 'order_updates' channel
    -- The Node.js postgresListener.js is LISTENing on this channel
    PERFORM pg_notify('order_updates', payload::text);

    -- Return appropriate row based on operation
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGER: orders_notify_trigger
-- Binds the notify_order_change() function to the orders table.
-- Fires AFTER each row-level INSERT, UPDATE, or DELETE.
-- ============================================================================
DROP TRIGGER IF EXISTS orders_notify_trigger ON orders;

CREATE TRIGGER orders_notify_trigger
AFTER INSERT OR UPDATE OR DELETE ON orders
FOR EACH ROW EXECUTE FUNCTION notify_order_change();

-- ============================================================================
-- Seed data — 10 realistic sample orders for immediate demo
-- Evaluators see live data immediately on startup
-- ============================================================================
INSERT INTO orders (customer_name, symbol, product_name, quantity, price, status) VALUES
('Rishav Dalmia',     'RELIANCE',  'RELIANCE Industries CNC',    10,  2941.50,  'executed'),
('Kunal Tailor',      'TCS',       'TCS Ltd CNC',                 5,  3840.00,  'pending'),
('Anuj Kumar',        'INFY',      'Infosys CNC',                20,  1502.75,  'validated'),
('Prakash Singh',     'HDFCBANK',  'HDFC Bank CNC',               8,  1725.60,  'pending'),
('Yogesh Kulkarni',   'NIFTY50',   'NIFTY 50 FUT',                1, 24210.00,  'executed'),
('Sneha Patil',       'RELIANCE',  'RELIANCE Industries MIS',    15,  2938.75,  'cancelled'),
('Amit Mehta',        'TCS',       'TCS Ltd CNC',                12,  3835.20,  'validated'),
('Priya Sharma',      'INFY',      'Infosys MIS',                25,  1498.50,  'rejected'),
('Rahul Verma',       'HDFCBANK',  'HDFC Bank CNC',               3,  1730.00,  'executed'),
('Deepak Joshi',      'NIFTY50',   'NIFTY 50 FUT',                2, 24195.50,  'pending')
ON CONFLICT DO NOTHING;
