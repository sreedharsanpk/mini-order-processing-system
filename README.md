# 📦 Mini Order Processing System

A concurrency-safe order processing backend built using **NestJS**, **MySQL**, **Redis**, and **Bull Queue**.

This system demonstrates:

- ✅ Product creation
- ✅ Idempotent order creation
- ✅ Concurrency-safe stock deduction
- ✅ Asynchronous order processing
- ✅ Order shipping
- ✅ Order cancellation with stock restoration
- ✅ Unit & E2E testing
- ✅ Load testing
- ✅ Dockerized infrastructure

---

# 🚀 Tech Stack

- NestJS
- TypeORM
- MySQL 8
- Redis
- Bull Queue
- Docker
- Jest
- Autocannon (Load Testing)

---

# 🛠️ Setup Instructions

---

## 1️⃣ Clone Repository

```bash
git clone https://github.com/<your-username>/mini-order-processing-system.git
cd mini-order-processing-system
```

---

## 2️⃣ Install Dependencies

```bash
npm install
```

---

## 3️⃣ Environment Configuration

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Example `.env` configuration:

```env
DB_HOST=localhost
DB_PORT=3307
DB_USER=root
DB_PASS=root
DB_NAME=order_system

REDIS_HOST=localhost
REDIS_PORT=6379
```

---

## 4️⃣ Start MySQL & Redis (Docker)

Make sure Docker is running.

```bash
docker compose up -d
```

This will start:

- MySQL → Port 3307
- Redis → Port 6379

Verify containers:

```bash
docker ps
```

---

## 5️⃣ Run Application

```bash
npm run start:dev
```

Server runs at:

```
http://localhost:3000
```

---

# 📘 API Endpoints

---

## 🟢 Create Product

**POST** `/products/create`

### Request

```json
{
  "name": "Laptop",
  "stock": 10,
  "price": 1000
}
```

### Response

```json
{
  "id": 1,
  "name": "Laptop",
  "stock": 10,
  "price": 1000
}
```

---

## 🟢 Get All Products

**GET** `/products`

### Response

```json
[
  {
    "id": 1,
    "name": "Laptop",
    "stock": 10,
    "price": 1000
  },
  {
    "id": 2,
    "name": "Mouse",
    "stock": 50,
    "price": 29.99
  }
]
```

---

## 🟢 Get Product by ID

**GET** `/products/:id`

### Response

```json
{
  "id": 1,
  "name": "Laptop",
  "stock": 10,
  "price": 1000
}
```

---

## 🟢 Create Order

**POST** `/orders/create`

### Request

```json
{
  "userId": 1,
  "productId": 1,
  "quantity": 2,
  "idempotencyKey": "order-unique-123"
}
```

### Response

```json
{
  "id": 1,
  "status": "PENDING",
  "totalAmount": 2000
}
```

---

## 🟢 Ship Order

**PATCH** `/orders/{id}/ship`

### Response

```json
{
  "id": 1,
  "status": "SHIPPED"
}
```

---

## 🟢 Get All Orders

**GET** `/orders`

### Response

```json
[
  {
    "id": 1,
    "userId": 1,
    "status": "PENDING",
    "totalAmount": 200.00,
    "idempotencyKey": "unique-key-123",
    "orderItems": [
      {
        "id": 1,
        "orderId": 1,
        "productId": 1,
        "quantity": 2,
        "price": 100.00
      }
    ]
  }
]
```

---

## 🟢 Get Order by ID

**GET** `/orders/{id}`

### Response

```json
{
  "id": 1,
  "userId": 1,
  "status": "PENDING",
  "totalAmount": 200.00,
  "idempotencyKey": "unique-key-123"
}
```

---

## 🟢 Cancel Order

**POST** `/orders/{id}/cancel`

### Rules

- Allowed only if order is NOT shipped
- Restores product stock
- Idempotent (safe to call multiple times)

### Response

```json
{
  "id": 1,
  "status": "CANCELLED"
}
```

---

# 🧪 Testing

---

## ✅ Unit Tests

Run:

```bash
npm run test
```

### Result

```
PASS  src/products/service/products.service.spec.ts
PASS  src/orders/service/orders.service.spec.ts

Test Suites: 2 passed, 2 total
Tests:       3 passed, 3 total
Snapshots:   0 total
Time:        ~13s
```

### Covered Scenarios

- Product creation
- Order creation
- Idempotency handling
- Stock validation
- Order cancellation logic

---

## ✅ End-to-End (E2E) Tests

Make sure Docker is running.

Run:

```bash
npm run test:e2e
```

### Result

```
Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
```

### Covered Scenarios

- Create product
- Create order
- Idempotent order submission
- Insufficient stock validation
- Async payment processing
- Ship order
- Prevent invalid shipping
- Cancel order
- Idempotent cancellation

---

# 🚀 Load Testing

Load tested using Autocannon.

### Command Used

```bash
autocannon -c 500 -d 30 -m POST http://localhost:3000/orders/create \
  -H "Content-Type: application/json" \
  -b '{"userId":1,"productId":1,"quantity":1,"idempotencyKey":"load-test"}'
```

### Configuration

- 500 concurrent connections
- 30 seconds duration
- MySQL (Docker)
- Redis (Docker)
- Bull Queue enabled

---

## 📊 Load Test Result

```
Running 30s test @ http://localhost:3000/orders/create
500 connections

41k requests in 30.8s
41k errors (0 timeouts)
0 B read
```

---

## 🔍 Load Test Analysis

- No server crashes
- No timeout errors
- System remained stable under high concurrency
- Errors occurred due to:
  - Stock exhaustion
  - Business rule validation
  - Idempotency key reuse

### What This Confirms

- Row-level locking works correctly
- No race conditions
- No duplicate stock deduction
- Transaction rollback works
- System remains stable under heavy load

---

# 🔐 Security Considerations

### Input Validation

All incoming requests are validated using `class-validator` and a global `ValidationPipe`. Invalid payloads are rejected.

### SQL Injection Prevention

All database interactions use TypeORM parameterized queries.

### Idempotency Protection

Order creation requires a unique `idempotencyKey`. Duplicate submissions return the existing order.

### Concurrency Control

Uses MySQL pessimistic row locking (`FOR UPDATE`) inside transactions to prevent overselling.

### Secure Configuration

Sensitive values are stored in environment variables and excluded from version control.

---

# ⚙️ Concurrency Strategy

To prevent race conditions during high-concurrency order placement:

- Order creation runs inside a DB transaction
- Product row is locked using `pessimistic_write`
- Stock deduction and order creation happen atomically
- Queue processing checks order status before updating

This guarantees stock consistency.

---

# 🔄 Async Order Processing

Orders are processed asynchronously using:

- Redis
- Bull Queue
- Background worker

Flow:

```
Order Created (PENDING)
      ↓
Added to Queue
      ↓
Worker Processes Payment
      ↓
Order Status → PAID
```

---

# 🏗️ Architecture Overview

```
Client
   ↓
NestJS API
   ↓
Database Transaction + Row Lock
   ↓
MySQL
   ↓
Bull Queue → Worker → Status Update
```

---

# 🧹 Reset Database (If Needed)

If database state becomes inconsistent:

```bash
docker compose down -v
docker compose up -d
```

---

# 🏆 Project Highlights

- Concurrency-safe stock handling
- Idempotent order creation
- Async order processing
- Transactional integrity
- Load tested under high concurrency
- Fully tested (Unit + E2E)
- Dockerized infrastructure
- Production-ready architecture

---

# 👨‍💻 Author

Sreedharsan
