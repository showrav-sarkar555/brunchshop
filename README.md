# 🏪 Branch-Based Shop Management System

A comprehensive multi-branch retail management system built with Node.js, Express.js, and MongoDB. Features centralized admin control, branch-specific employee access, real-time inventory tracking, Point of Sale (POS), and complete sales management.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg)
![MongoDB](https://img.shields.io/badge/mongodb-%3E%3D5.0-green.svg)

## ✨ Features

### 🔐 Authentication & Authorization
- **Google OAuth 2.0** - Secure login with Google accounts
- **Role-Based Access Control (RBAC)** - Admin and Employee roles
- **JWT Authentication** - Secure token-based sessions
- **Branch Isolation** - Employees can only access their branch data

### 👨‍💼 Admin Features
- **Dashboard** - Overview of all branches, sales, and inventory
- **Analytics Charts** - 14-day revenue trend (line) + Branch revenue share (doughnut), powered by Chart.js, dark-mode aware
- **Branch Management** - Create, edit, and manage multiple branches
- **Employee Management** - Assign employees to branches
- **Customer Management & Loyalty** ⭐ NEW - Customer database with auto-tier (Bronze/Silver/Gold/Platinum), loyalty points (1 pt per ৳100), manual point adjustment, top-spenders stats
- **Stock Transfers** ⭐ NEW - Inter-branch inventory movement with 3-stage workflow: Dispatch → In Transit → Receive (auto stock deduction/addition); admin can also Cancel transfers
- **Product Catalog** - Centralized product management
- **Inventory Control** - Distribute products across branches
- **Offers & Promotions** - Create discounts and special offers
- **Sales Reports** - Comprehensive analytics and reporting
- **Defect Management** - Review and approve defect reports

### 👷 Employee Features
- **Point of Sale (POS)** - Fast and intuitive sales interface
- **Product Search** - Quick search by name, SKU, or barcode
- **Cart Management** - Easy add/remove items with quantity control
- **Customer Lookup at POS** ⭐ NEW - Search customer by phone/name with type-ahead, auto-create new customer from phone+name
- **Loyalty Redemption** ⭐ NEW - Redeem accumulated points (1 pt = ৳1) at checkout; points auto-earned on every sale
- **Payment Processing** - Cash, card, and mobile payments (bKash / Rocket / Nagad)
- **Receipt Printing** - Generate and print receipts
- **Inventory View** - Check stock levels in real-time
- **Defect Reporting** - Report damaged, expired, or defective products
- **Returns & Exchanges** - Handle returns with refund or even-exchange
- **Sales History** - View personal sales records

## 🏗️ Project Structure

```
database project/
├── backend/
│   ├── config/
│   │   ├── constants.js      # App constants
│   │   ├── db.js             # MongoDB connection
│   │   └── passport.js       # Google OAuth strategy
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── branchController.js
│   │   ├── customerController.js      ⭐ NEW
│   │   ├── defectController.js
│   │   ├── employeeController.js
│   │   ├── inventoryController.js
│   │   ├── offerController.js
│   │   ├── productController.js
│   │   ├── reportController.js
│   │   ├── returnController.js
│   │   ├── salesController.js
│   │   └── stockTransferController.js ⭐ NEW
│   ├── middleware/
│   │   ├── auth.js           # JWT & role verification
│   │   ├── branchIsolation.js # Branch data isolation
│   │   └── errorHandler.js   # Global error handling
│   ├── models/
│   │   ├── ActivityLog.js
│   │   ├── Branch.js
│   │   ├── Customer.js              ⭐ NEW (loyalty + tiers)
│   │   ├── Defect.js
│   │   ├── Inventory.js
│   │   ├── Offer.js
│   │   ├── Product.js
│   │   ├── Return.js
│   │   ├── Sale.js                  (now references Customer + tracks loyalty)
│   │   ├── StockTransfer.js         ⭐ NEW (inter-branch transfers)
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── branchRoutes.js
│   │   ├── customerRoutes.js        ⭐ NEW
│   │   ├── defectRoutes.js
│   │   ├── employeeRoutes.js
│   │   ├── inventoryRoutes.js
│   │   ├── offerRoutes.js
│   │   ├── productRoutes.js
│   │   ├── reportRoutes.js
│   │   ├── returnRoutes.js
│   │   ├── salesRoutes.js
│   │   └── stockTransferRoutes.js   ⭐ NEW
│   ├── package.json
│   └── server.js
│
└── frontend/
    ├── css/
    │   └── styles.css        # Global styles
    ├── js/
    │   ├── api.js            # API helper functions
    │   ├── auth.js           # Authentication utilities
    │   └── config.js         # Frontend configuration
    ├── pages/
    │   ├── admin/
    │   │   ├── dashboard.html        (now with Chart.js analytics)
    │   │   ├── branches.html
    │   │   ├── products.html
    │   │   ├── inventory.html
    │   │   ├── stock-transfers.html  ⭐ NEW
    │   │   ├── employees.html
    │   │   ├── customers.html        ⭐ NEW
    │   │   ├── offers.html
    │   │   ├── sales.html
    │   │   ├── defects.html
    │   │   └── reports.html
    │   └── employee/
    │       ├── dashboard.html
    │       ├── pos.html              (with customer + loyalty integration)
    │       ├── inventory.html
    │       ├── defects.html
    │       ├── returns.html
    │       └── sales-history.html
    ├── index.html            # Landing page
    ├── login.html            # Login page
    └── auth-callback.html    # OAuth callback handler

start.ps1 / start.bat        ⭐ NEW — One-click launcher (kills stale node, starts both servers, opens index.html)
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 16.0.0
- **MongoDB** >= 5.0 (local or MongoDB Atlas)
- **Google Cloud Console Account** (for OAuth)

### ⚡ One-Click Quick Start (Windows)

After installing dependencies once (`cd backend && npm install`), simply double-click **`start.bat`** in the project root, or run from PowerShell:

```powershell
.\start.ps1
```

This will:
1. Stop any stale `node` processes
2. Open the **backend** in a new window (http://localhost:3000)
3. Open the **frontend** in a new window (http://localhost:8080)
4. Wait until the frontend is ready, then automatically launch your browser at the **landing page** (`index.html`)

To stop, just close the two PowerShell windows.

### Manual Setup (cross-platform)

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd "database project"
```

### 2. Setup Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing one
3. Navigate to **APIs & Services** > **Credentials**
4. Click **Create Credentials** > **OAuth client ID**
5. Select **Web application**
6. Add authorized JavaScript origins:
   - `http://localhost:3000`
   - `http://localhost:5500` (if using Live Server)
7. Add authorized redirect URIs:
   - `http://localhost:3000/api/auth/google/callback`
8. Copy the **Client ID** and **Client Secret**

### 3. Configure Environment Variables

Create a `.env` file in the `backend` directory:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# MongoDB Connection
MONGODB_URI=mongodb://localhost:27017/branchshop
# For MongoDB Atlas:
# MONGODB_URI=mongodb+srv://<username>:<password>@cluster.xxxxx.mongodb.net/branchshop

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Frontend URL (for CORS and redirects)
FRONTEND_URL=http://localhost:5500
```

### 4. Install Dependencies

```bash
cd backend
npm install
```

### 5. Start MongoDB

**Local MongoDB:**
```bash
mongod
```

**Or use MongoDB Atlas** (update MONGODB_URI in .env)

### 6. Start the Backend Server

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000`

### 7. Start the Frontend

You can use any static file server. Recommended options:

**Option A: VS Code Live Server Extension**
1. Install "Live Server" extension in VS Code
2. Open `frontend/index.html`
3. Click "Go Live" in the status bar

**Option B: Using Python**
```bash
cd frontend
python -m http.server 5500
```

**Option C: Using Node.js serve**
```bash
npx serve frontend -p 5500
```

### 8. Access the Application

- **Landing Page:** http://localhost:5500
- **Login Page:** http://localhost:5500/login.html
- **API Base URL:** http://localhost:3000/api

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/auth/google` | Initiate Google OAuth |
| GET | `/api/auth/google/callback` | OAuth callback |
| POST | `/api/auth/demo-login` | Demo login (development only) |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout |

### Branches (Admin Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/branches` | Get all branches |
| POST | `/api/branches` | Create branch |
| GET | `/api/branches/:id` | Get branch by ID |
| PUT | `/api/branches/:id` | Update branch |
| DELETE | `/api/branches/:id` | Delete branch |

### Products (Admin Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | Get all products |
| POST | `/api/products` | Create product |
| GET | `/api/products/:id` | Get product by ID |
| PUT | `/api/products/:id` | Update product |
| DELETE | `/api/products/:id` | Delete product |

### Inventory
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/inventory` | Get inventory (branch-filtered for employees) |
| POST | `/api/inventory` | Add inventory (Admin) |
| PUT | `/api/inventory/:id` | Update inventory (Admin) |
| POST | `/api/inventory/transfer` | Transfer between branches (Admin) |

### Sales
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sales` | Get sales (branch-filtered for employees) |
| POST | `/api/sales` | Create sale |
| GET | `/api/sales/:id` | Get sale by ID |

### Employees (Admin Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/employees` | Get all employees |
| POST | `/api/employees` | Create employee |
| PUT | `/api/employees/:id` | Update employee |
| DELETE | `/api/employees/:id` | Delete employee |

### Offers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/offers` | Get offers |
| POST | `/api/offers` | Create offer (Admin) |
| PUT | `/api/offers/:id` | Update offer (Admin) |
| DELETE | `/api/offers/:id` | Delete offer (Admin) |

### Defects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/defects` | Get defects |
| POST | `/api/defects` | Report defect |
| PUT | `/api/defects/:id/review` | Review defect (Admin) |

### Reports (Admin Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports/dashboard` | Dashboard stats |
| GET | `/api/reports/sales` | Sales analytics |
| GET | `/api/reports/inventory` | Inventory report |

### Customers & Loyalty ⭐ NEW
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/customers` | List/search customers (?search=&tier=&phone=) |
| POST | `/api/customers` | Create customer (Admin or Employee at POS) |
| GET | `/api/customers/:id` | Get one customer + recent purchases |
| PUT | `/api/customers/:id` | Update customer (Admin) |
| DELETE | `/api/customers/:id` | Soft-deactivate customer (Admin) |
| POST | `/api/customers/:id/adjust-points` | Manual points adjustment (Admin) |
| GET | `/api/customers/stats/summary` | Customer KPIs by tier (Admin) |

**Loyalty rules:** 1 point earned per ৳100 spent · 1 point = ৳1 redeem value · auto-tier on `totalSpent`: ≥20k Silver, ≥50k Gold, ≥100k Platinum.

### Stock Transfers ⭐ NEW
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/stock-transfers` | List transfers (filter by ?status=&branchId=) |
| POST | `/api/stock-transfers` | Create dispatch (Admin) — deducts source stock immediately |
| GET | `/api/stock-transfers/:id` | Get one transfer |
| POST | `/api/stock-transfers/:id/complete` | Receive at destination → adds stock there |
| POST | `/api/stock-transfers/:id/cancel` | Cancel & restore source stock (Admin) |

## 🔒 Security Features

- **Password Hashing** - bcryptjs with salt rounds
- **JWT Tokens** - Secure, httpOnly cookies
- **CORS** - Configured origin restrictions
- **Rate Limiting** - Prevents brute force attacks
- **Helmet.js** - Security headers
- **Input Validation** - Sanitized inputs
- **Branch Isolation** - Data segregation by branch

## 🎨 Frontend Features

- **Responsive Design** - Mobile-first approach
- **Modern UI** - Clean, intuitive interface
- **Real-time Updates** - Dynamic data loading
- **Toast Notifications** - User feedback
- **Chart.js Integration** - Beautiful analytics
- **Print Support** - Receipt and report printing

## 📊 Database Models

### User
```javascript
{
  googleId: String,
  email: String (unique),
  name: String,
  role: String (admin/employee),
  branch: ObjectId (ref: Branch),
  status: String (active/inactive)
}
```

### Branch
```javascript
{
  name: String,
  code: String (unique),
  address: Object,
  phone: String,
  manager: ObjectId (ref: User),
  status: String (active/inactive)
}
```

### Product
```javascript
{
  name: String,
  sku: String (unique),
  barcode: String,
  category: String,
  price: Number,
  costPrice: Number,
  description: String,
  reorderLevel: Number,
  status: String (active/inactive)
}
```

### Inventory
```javascript
{
  branch: ObjectId (ref: Branch),
  product: ObjectId (ref: Product),
  quantity: Number,
  lastRestocked: Date
}
```

### Sale
```javascript
{
  invoiceNumber: String (unique),
  branch: ObjectId (ref: Branch),
  cashier: ObjectId (ref: User),
  items: Array,
  subtotal: Number,
  discount: Number,
  tax: Number,
  grandTotal: Number,
  paymentMethod: String
}
```

## 🧪 Testing

### Demo Login (Development Only)

For testing without Google OAuth:

1. Ensure `NODE_ENV=development` in .env
2. Use the "Demo Login" buttons on the login page
3. Admin and Employee demo accounts are auto-created

### Manual API Testing

Use Postman or curl:

```bash
# Get auth token (demo mode)
curl -X POST http://localhost:3000/api/auth/demo-login \
  -H "Content-Type: application/json" \
  -d '{"role": "admin"}'

# Use token in subsequent requests
curl http://localhost:3000/api/products \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 🚀 Deployment

### Production Checklist

1. Set `NODE_ENV=production`
2. Use strong `JWT_SECRET`
3. Configure MongoDB Atlas
4. Update CORS origins
5. Enable HTTPS
6. Set up PM2 or Docker

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --only=production
COPY backend/ .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Express.js](https://expressjs.com/)
- [MongoDB](https://www.mongodb.com/)
- [Passport.js](http://www.passportjs.org/)
- [Chart.js](https://www.chartjs.org/)
- [Font Awesome](https://fontawesome.com/)

---

Made with ❤️ for retail management
