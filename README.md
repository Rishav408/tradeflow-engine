# ⚡ TradeFlow Engine

> **Real-Time Event-Driven Trading Order Infrastructure Simulator**

TradeFlow Engine is a real-time event-driven trading order infrastructure simulator built to demonstrate scalable backend architecture patterns used in modern algo-trading systems. The system leverages PostgreSQL's native **LISTEN/NOTIFY** mechanism to propagate database-level changes to all connected WebSocket clients instantly — without polling.

This architecture mirrors how trading platforms like APT internally propagate order lifecycle events to dashboards, audit services, and analytics consumers.

**Built for:** APT Backend Internship Assignment — Atypical Technologies Pvt. Ltd.

---

## 1. Problem Statement

### Why Not Polling?

Traditional polling-based systems hit severe limitations in fintech:

| Metric | Polling (1s interval) | Event-Driven (this project) |
|---|---|---|
| Latency | 0–1000ms (avg 500ms) | < 50ms |
| DB Load | N queries/sec per client | 0 queries (trigger-based) |
| Bandwidth | Constant traffic | Only on change |
| Scalability | Linear cost growth | Near-constant |

In trading, **500ms of latency** can mean the difference between a profitable execution and a missed opportunity. Event-driven architecture eliminates this waste entirely.

### What "Event-Driven" Means Here

The Socket.IO event is fired by a **PostgreSQL trigger**, not by the API handler. This means:
- Direct DB edits (via psql, admin panels) still propagate to dashboards
- Any microservice writing to the orders table triggers real-time updates
- The database is the **single source of truth** for event emission

---

## 2. Architecture

```
Client HTTP Request (REST API)
        ↓
   Node.js / Express
        ↓
   PostgreSQL (INSERT/UPDATE/DELETE on orders table)
        ↓
   DB Trigger fires automatically (notify_order_change)
        ↓
   pg_notify("order_updates", JSON payload)
        ↓
   Node.js pgListener (dedicated LISTEN client)
        ↓
   Socket.IO broadcast → io.emit("order_event", payload)
        ↓
   React Dashboard updates in real-time
       (zero polling, zero refresh)
```

### Key Architectural Decision

The `postgresListener.js` uses a **dedicated `pg.Client`** (NOT a pool connection) because:
- `pg.Pool` recycles connections after queries, which kills `LISTEN` state
- A dedicated client maintains a persistent, long-lived connection
- This is the standard pattern for PostgreSQL pub/sub consumers

---

## 3. Why PostgreSQL LISTEN/NOTIFY?

| Alternative | Drawback |
|---|---|
| **Polling** | Wasteful — queries DB even when nothing changed |
| **Webhooks** | Not DB-native — requires application-level event emission |
| **Debezium CDC** | Overkill for this scope — requires Kafka, Zookeeper |
| **Redis Pub/Sub** | Extra infrastructure — Postgres already has this built-in |

**LISTEN/NOTIFY advantages:**
- ✅ **DB-level reactivity**: even direct DB changes propagate
- ✅ **Decoupled**: trigger fires regardless of which service modified data
- ✅ **Efficient**: single persistent connection vs. polling every N ms
- ✅ **Zero additional infrastructure**: built into PostgreSQL

---

## 4. Why WebSockets (Socket.IO) over SSE or Long Polling?

- **Bidirectional**: enables future features like client-to-server commands
- **Reconnection**: Socket.IO has built-in reconnection with exponential backoff
- **Rooms/Namespaces**: supports per-user or per-symbol event filtering (future)
- **Binary support**: can transmit complex payloads efficiently
- **Browser support**: works everywhere, with polling fallback

---

## 5. Scalability Considerations

### Current Architecture
```
Postgres LISTEN/NOTIFY → Single Node.js Instance → Socket.IO → Clients
```

### Future Scaling Path
```
Postgres WAL → Debezium CDC → Kafka Topic → Multiple Node.js Consumers
                                                      ↓
                                              Redis Pub/Sub (Socket adapter)
                                                      ↓
                                          Horizontally Scaled Socket.IO Servers
                                                      ↓
                                                  Clients
```

**Additional considerations:**
- **Connection pooling**: `pg.Pool` with max 10 connections for API queries
- **Debouncing**: rapid DB changes could be debounced before broadcast
- **Event deduplication**: idempotency keys prevent duplicate processing
- **Rate limiting**: protect order creation endpoint from abuse

---

## 6. Design Decisions

| Decision | Rationale |
|---|---|
| **Raw SQL over ORM** | Triggers and LISTEN/NOTIFY require direct SQL control |
| **Dedicated listener client** | Pool connections get recycled, killing LISTEN state |
| **Audit in trigger (not app)** | Guarantees every change is captured, even direct DB edits |
| **Socket.IO singleton pattern** | Avoids circular imports between socket and DB listener |
| **Custom logger (no Winston)** | Lean dependency tree; colored output for dev readability |
| **Express over Fastify** | JD requirement; industry standard for the target audience |

---

## 7. How to Run

### Option 1 — Docker (Recommended)
```bash
docker-compose up --build
```
- Frontend: http://localhost:5173
- Backend API: http://localhost:4000
- PostgreSQL: localhost:5432

### Option 2 — Manual Setup

**Prerequisites:** Node.js 20+, PostgreSQL 15+

```bash
# 1. Create database
psql -U postgres -c "CREATE DATABASE tradeflow;"

# 2. Start backend
cd backend
cp .env.example .env  # Edit with your DB credentials
npm install
npm run dev

# 3. Start frontend (new terminal)
cd frontend
npm install
npm run dev
```

The backend auto-initializes tables, triggers, and seed data on first startup.

---

## 8. API Documentation

### Orders

| Method | Endpoint | Description | Status |
|---|---|---|---|
| `GET` | `/api/orders` | List all orders (latest first) | 200 |
| `GET` | `/api/orders/:id` | Get single order | 200 / 404 |
| `POST` | `/api/orders` | Create new order | 201 |
| `PUT` | `/api/orders/:id` | Update order | 200 / 404 |
| `DELETE` | `/api/orders/:id` | Delete order | 200 / 404 |

### Audit Logs

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/audit-logs` | All audit entries |
| `GET` | `/api/audit-logs/:orderId` | Audit history for specific order |

### Health

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Server status, uptime, connected clients |

### Example: Create Order
```bash
curl -X POST http://localhost:4000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "Rishav Dalmia",
    "symbol": "RELIANCE",
    "product_name": "RELIANCE Industries CNC",
    "quantity": 10,
    "price": 2941.50,
    "status": "pending"
  }'
```

---

## 9. WebSocket Event Reference

| Event | Direction | Payload |
|---|---|---|
| `order_event` | Server → Client | `{ operation: "INSERT\|UPDATE\|DELETE", data: { id, symbol, status, ... } }` |
| `metrics_update` | Server → Client | `{ connectedClients, uptime, totalEvents, timestamp }` |
| `market_tick` | Server → Client | `{ ticks: [{ symbol, price, change }] }` |

---

## 10. Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 LTS |
| Framework | Express 4.x |
| Real-Time | Socket.IO 4.x |
| Database | PostgreSQL 15 |
| DB Driver | pg (node-postgres) |
| Frontend | React 18 + Vite |
| HTTP Client | axios |
| Containerization | Docker Compose |

---

## 11. Future Improvements

- 🔐 JWT authentication on socket connections
- 📡 Redis adapter for horizontal Socket.IO scaling
- 📨 Kafka integration for event durability and replay
- 🛡️ Rate limiting on order creation endpoint
- 💀 Dead letter queue for failed notifications
- 📊 Grafana dashboard for system metrics
- 🔍 Full-text search on orders
- 📱 Mobile-responsive dashboard redesign

---

## Project Structure

```
tradeflow-engine/
├── backend/
│   └── src/
│       ├── config/db.js              # PostgreSQL pool
│       ├── controllers/              # HTTP handlers
│       ├── routes/                   # Express routes
│       ├── services/                 # Business logic
│       ├── listeners/                # PostgreSQL LISTEN/NOTIFY
│       ├── sockets/                  # Socket.IO setup
│       ├── triggers/                 # SQL triggers + seed data
│       ├── middleware/               # Error handler
│       ├── utils/                    # Logger
│       ├── app.js                    # Express app
│       └── server.js                 # Entry point
├── frontend/
│   └── src/
│       ├── components/               # React components
│       ├── hooks/                    # Custom hooks
│       ├── services/                 # API client
│       ├── App.jsx                   # Main app
│       └── index.css                 # Design system
├── docker-compose.yml
└── README.md
```

---

*Built for APT Backend Internship — Atypical Technologies Pvt. Ltd.*
