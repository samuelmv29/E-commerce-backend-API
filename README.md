# E-Commerce Backend API

A RESTful backend API powering an e-commerce platform with product catalog, cart management, checkout, order lifecycle, and payment processing.

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **Framework:** Express.js
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Auth:** JWT (access + refresh tokens)
- **Validation:** Zod
- **Security:** Helmet, CORS, bcryptjs, rate limiting

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+

### Setup

```bash
# Install dependencies
npm install

# Copy environment file and fill in your values
cp .env.example .env

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed the database with sample data
npm run db:seed

# Start development server
npm run dev
```

The server starts at `http://localhost:3000`.

### Seed Accounts

| Email                  | Password     | Role     |
| ---------------------- | ------------ | -------- |
| admin@store.com        | admin123     | ADMIN    |
| customer@example.com   | customer123  | CUSTOMER |

## API Endpoints

All endpoints are prefixed with `/api`.

### Health Check

| Method | Path          | Description       |
| ------ | ------------- | ----------------- |
| GET    | `/api/health` | Server health     |

### Auth (`/api/auth`)

| Method | Path       | Auth | Description              |
| ------ | ---------- | ---- | ------------------------ |
| POST   | `/register`| No   | Register a new user      |
| POST   | `/login`   | No   | Login, receive tokens    |
| POST   | `/refresh` | No   | Refresh access token     |

### Products (`/api/products`)

| Method | Path       | Auth  | Description                          |
| ------ | ---------- | ----- | ------------------------------------ |
| GET    | `/`        | No    | List products (pagination, filters)  |
| GET    | `/:id`     | No    | Get product details                  |
| POST   | `/`        | Admin | Create product                       |
| PUT    | `/:id`     | Admin | Update product                       |
| DELETE | `/:id`     | Admin | Soft/hard delete (`?hard=true`)      |

**Query parameters for listing:** `page`, `limit`, `category`, `minPrice`, `maxPrice`, `search`, `sort` (`price_asc`, `price_desc`, `newest`)

### Inventory (`/api/inventory`)

| Method | Path           | Auth  | Description           |
| ------ | -------------- | ----- | --------------------- |
| GET    | `/:productId`  | Admin | Get product inventory |
| PATCH  | `/:productId`  | Admin | Adjust stock count    |

### Cart (`/api/cart`)

| Method | Path                  | Auth     | Description         |
| ------ | --------------------- | -------- | ------------------- |
| GET    | `/`                   | Customer | Get cart             |
| POST   | `/items`              | Customer | Add item to cart     |
| PATCH  | `/items/:productId`   | Customer | Update item quantity |
| DELETE | `/items/:productId`   | Customer | Remove item          |

### Orders (`/api/orders`)

| Method | Path            | Auth     | Description                          |
| ------ | --------------- | -------- | ------------------------------------ |
| POST   | `/checkout`     | Customer | Create order from cart               |
| GET    | `/my`           | Customer | List my orders                       |
| GET    | `/my/:id`       | Customer | Get my order details                 |
| GET    | `/`             | Admin    | List all orders (filters)            |
| GET    | `/:id`          | Admin    | Get any order details                |
| PATCH  | `/:id/status`   | Admin    | Update order status                  |

**Idempotency:** Pass `Idempotency-Key` header with checkout to prevent duplicate orders.

**Admin query parameters:** `page`, `limit`, `status`, `startDate`, `endDate`

### Payments (`/api/payments`)

| Method | Path              | Auth     | Description                |
| ------ | ----------------- | -------- | -------------------------- |
| POST   | `/:orderId/pay`   | Customer | Pay for an order (stub)    |

## Order Status Lifecycle

```
CREATED -> PAID -> PROCESSING -> SHIPPED -> DELIVERED
    \        \         \
     \-> CANCELLED  CANCELLED  CANCELLED
```

Cancellation before shipping restocks inventory automatically.

## Business Rules

- **Price snapshots:** Order items capture product name and price at purchase time
- **Stock validation:** Inventory is checked and atomically decremented during checkout
- **Idempotent checkout:** Duplicate requests with the same idempotency key return the existing order
- **Role-based access:** Admins manage products/inventory/orders; customers manage their cart and view their orders
- **Pagination:** All list endpoints support `page` and `limit` parameters

## Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      { "field": "email", "message": "Invalid email" }
    ]
  }
}
```

## Project Structure

```
src/
  config/          Database and environment configuration
  middleware/      Auth, validation, error handling, logging
  modules/
    auth/          Register, login, token refresh
    products/      Product CRUD and search
    inventory/     Stock management
    cart/           Cart operations
    orders/        Checkout, lifecycle, history
    payments/      Payment stub
  utils/           Error classes, pagination, response helpers
  app.ts           Express app setup
  server.ts        Entry point
prisma/
  schema.prisma    Database schema
  seed.ts          Seed data
```

## Scripts

| Command           | Description                    |
| ----------------- | ------------------------------ |
| `npm run dev`     | Start dev server with hot reload |
| `npm run build`   | Compile TypeScript             |
| `npm start`       | Run compiled production build  |
| `npm run db:generate` | Generate Prisma client    |
| `npm run db:migrate`  | Run database migrations   |
| `npm run db:push`     | Push schema to database   |
| `npm run db:seed`     | Seed sample data          |
