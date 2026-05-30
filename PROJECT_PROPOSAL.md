# Project Proposal: BranchShop — Multi-Branch Retail Management System

---

## 1. Project Title

**BranchShop: A Web-Based Multi-Branch Retail Shop Management System**

---

## 2. Team Information

| Role | Name | ID |
|------|------|----|
| Team Member | *(Fill in)* | *(Fill in)* |
| Team Member | *(Fill in)* | *(Fill in)* |
| Team Member | *(Fill in)* | *(Fill in)* |

**Course:** CSE *(Fill in course code)* — Database Systems  
**Instructor:** *(Fill in)*  
**Semester:** Spring 2026  
**Submission Date:** April 2026

---

## 3. Abstract

BranchShop is a full-stack web application designed to streamline the management of multi-branch retail businesses. The system provides a centralized platform where an administrator can manage multiple store locations, track inventory across branches in real-time, run a point-of-sale (POS) system, manage employees with role-based access, apply promotional offers, handle product returns and defective items, and generate comprehensive analytics reports. Built on the MERN-adjacent stack (MongoDB, Express.js, Node.js, Vanilla JavaScript frontend), BranchShop demonstrates real-world database design principles including schema relationships, indexing, aggregation pipelines, and data isolation across organizational branches.

---

## 4. Problem Statement & Motivation

Small-to-medium retail businesses operating across multiple branches face significant operational challenges:

- **Fragmented Data:** Each branch often maintains its own inventory records, leading to inconsistencies and stockouts.
- **Lack of Centralized Control:** Business owners have no unified view of sales, revenue, or employee performance across locations.
- **Security Gaps:** Without proper access control, employees may access data beyond their scope.
- **Manual Processes:** Offer management, return tracking, and defect reporting are often handled manually, leading to errors.

**Motivation:** This project addresses these pain points by building a unified, database-driven management system that demonstrates how modern NoSQL databases (MongoDB) can model complex business domains with relationships, embedded documents, and aggregation frameworks.

---

## 5. Objectives

1. Design and implement a normalized MongoDB schema with proper relationships between entities (Users, Branches, Products, Sales, Returns, Offers, Defects, Inventory).
2. Build a RESTful API backend using Express.js with authentication, authorization, and CRUD operations for all entities.
3. Implement role-based access control (RBAC) with Admin and Employee roles, ensuring branch-level data isolation.
4. Develop a responsive, single-page-like frontend for both admin dashboards and employee POS systems.
5. Demonstrate advanced database features: aggregation pipelines for analytics, indexed queries for performance, and transactional patterns for data consistency.

---

## 6. System Features & Scope

### 6.1 Core Modules

| # | Module | Description |
|---|--------|-------------|
| 1 | **Authentication** | Google OAuth 2.0 + JWT-based session management with Passport.js |
| 2 | **Branch Management** | CRUD operations for store locations (Admin only) |
| 3 | **Employee Management** | Assign/remove employees to branches, manage roles |
| 4 | **Product Catalog** | Centralized product management with SKU, categories, pricing |
| 5 | **Inventory Management** | Per-branch stock tracking, stock transfers, reorder alerts |
| 6 | **Point of Sale (POS)** | Employee-facing sales terminal with cart, discounts, receipts |
| 7 | **Sales & Invoicing** | Auto-generated invoice numbers, sales history, daily summaries |
| 8 | **Offers & Promotions** | Percentage/fixed discounts with scope rules (global/branch-specific) |
| 9 | **Returns Management** | Process customer returns with reason tracking and inventory adjustment |
| 10 | **Defect Tracking** | Report defective products with automatic inventory deduction |
| 11 | **Analytics Dashboard** | Chart.js-powered visual reports — revenue trends, branch comparisons, top products |

### 6.2 User Roles

| Role | Permissions |
|------|-------------|
| **Admin** | Full access to all modules, all branches, CRUD on all entities |
| **Employee** | Access limited to assigned branch — POS, view inventory, record returns/defects |

---

## 7. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Runtime** | Node.js v18+ | Server-side JavaScript execution |
| **Backend Framework** | Express.js v4 | RESTful API routing and middleware |
| **Database** | MongoDB v6+ (Atlas/Local) | NoSQL document database |
| **ODM** | Mongoose v7 | Schema modeling, validation, middleware hooks |
| **Authentication** | Passport.js + JWT | Google OAuth 2.0 strategy, token-based sessions |
| **Frontend** | Vanilla HTML/CSS/JS | No framework dependency, direct DOM manipulation |
| **Charts** | Chart.js v4 | Analytics and data visualization |
| **Icons** | Font Awesome 6 | UI iconography |
| **Typography** | Google Fonts (Inter) | Modern, clean typeface |

---

## 8. Database Design

### 8.1 Entity-Relationship Overview

The system uses **7 primary collections** with referential relationships via ObjectId:

```
Users ──────┐
            ├── Branches (user.branch → branch._id)
            │       │
Products ───┤       ├── Inventory (branch + product → stock)
            │       │
Sales ──────┤       ├── Returns (linked to sale + branch)
            │       │
Offers ─────┘       └── Defects (linked to product + branch)
```

### 8.2 Collection Schemas

#### Users Collection
```javascript
{
  _id: ObjectId,
  googleId: String,          // OAuth identifier
  email: String (unique, indexed),
  displayName: String,
  role: String (enum: ['admin', 'employee']),
  branch: ObjectId (ref: 'Branch'),  // Employee's assigned branch
  avatar: String,
  isActive: Boolean,
  lastLogin: Date,
  createdAt: Date
}
```

#### Branches Collection
```javascript
{
  _id: ObjectId,
  name: String (unique),
  code: String (unique, indexed),
  address: { street, city, state, zip },
  phone: String,
  manager: ObjectId (ref: 'User'),
  isActive: Boolean,
  createdAt: Date
}
```

#### Products Collection
```javascript
{
  _id: ObjectId,
  name: String,
  sku: String (unique, indexed),
  category: String,
  description: String,
  price: Number,
  costPrice: Number,
  unit: String,
  isActive: Boolean,
  createdAt: Date
}
```

#### Inventory Collection
```javascript
{
  _id: ObjectId,
  product: ObjectId (ref: 'Product'),
  branch: ObjectId (ref: 'Branch'),
  quantity: Number,
  reorderLevel: Number,
  lastRestocked: Date
}
// Compound index: { product: 1, branch: 1 } (unique)
```

#### Sales Collection
```javascript
{
  _id: ObjectId,
  invoiceNumber: String (unique, auto-generated),
  branch: ObjectId (ref: 'Branch'),
  employee: ObjectId (ref: 'User'),
  items: [{
    product: ObjectId,
    productName: String,
    quantity: Number,
    unitPrice: Number,
    discount: Number,
    total: Number
  }],
  subtotal: Number,
  discount: Number,
  tax: Number,
  total: Number,
  paymentMethod: String,
  offer: ObjectId (ref: 'Offer'),
  createdAt: Date
}
```

#### Offers Collection
```javascript
{
  _id: ObjectId,
  name: String,
  type: String (enum: ['percentage', 'fixed']),
  value: Number,
  scope: String (enum: ['global', 'branch']),
  branch: ObjectId (ref: 'Branch'),
  startDate: Date,
  endDate: Date,
  minPurchase: Number,
  maxUsage: Number,
  currentUsage: Number,
  isActive: Boolean
}
```

#### Returns Collection
```javascript
{
  _id: ObjectId,
  returnNumber: String (unique, auto-generated),
  sale: ObjectId (ref: 'Sale'),
  branch: ObjectId (ref: 'Branch'),
  items: [{
    product: ObjectId,
    quantity: Number,
    reason: String,
    condition: String
  }],
  totalRefund: Number,
  processedBy: ObjectId (ref: 'User'),
  createdAt: Date
}
```

### 8.3 Key Database Features Demonstrated

- **Referential Integrity** via Mongoose `ref` and `populate()`
- **Compound Indexes** for efficient multi-field queries (e.g., inventory by branch+product)
- **Aggregation Pipelines** for analytics (revenue by branch, top products, daily trends)
- **Pre/Post Middleware Hooks** for auto-generating invoice/return numbers and updating inventory
- **Data Isolation** — Employee queries are automatically scoped to their assigned branch

---

## 9. System Architecture

```
┌──────────────────────────────────────────┐
│              CLIENT (Browser)            │
│  ┌──────────┐  ┌──────────┐  ┌────────┐  │
│  │ Landing  │  │  Login   │  │ Dash-  │  │
│  │  Page    │  │  Page    │  │ board  │  │
│  └──────────┘  └──────────┘  └────────┘  │
│         Vanilla JS + CSS + Chart.js      │
└──────────────┬───────────────────────────┘
               │ HTTP/REST (JSON)
┌──────────────▼───────────────────────────┐
│           EXPRESS.js SERVER              │
│  ┌────────────────────────────────────┐  │
│  │  Middleware: CORS, Auth, Logger    │  │
│  ├────────────────────────────────────┤  │
│  │  Routes: /api/auth, /api/branches  │  │
│  │  /api/products, /api/inventory     │  │
│  │  /api/sales, /api/offers           │  │
│  │  /api/returns, /api/defects        │  │
│  ├────────────────────────────────────┤  │
│  │  Controllers + Mongoose Models     │  │
│  └────────────────────────────────────┘  │
└──────────────┬───────────────────────────┘
               │ Mongoose ODM
┌──────────────▼───────────────────────────┐
│           MongoDB (Atlas / Local)        │
│  Collections: users, branches, products, │
│  inventory, sales, offers, returns,      │
│  defects                                 │
└──────────────────────────────────────────┘
```

---

## 10. Module Descriptions

### 10.1 Authentication Module
Implements Google OAuth 2.0 via Passport.js. Upon successful authentication, a JWT token is issued and stored client-side. The first registered user with a designated admin email is automatically promoted to admin role. All subsequent API requests include the JWT for authorization.

### 10.2 Branch Management Module
Admins can create, edit, activate/deactivate, and delete branches. Each branch has a unique code, address, and optional manager assignment. Branch deletion is protected — branches with active inventory or sales records cannot be removed.

### 10.3 Inventory Module
Tracks stock quantities per product per branch using a compound-indexed collection. Supports stock additions, deductions (via sales), and reorder-level alerts. Inventory adjustments from sales, returns, and defects are handled automatically via Mongoose middleware hooks.

### 10.4 POS Module
A dedicated employee interface for processing sales. Features include product search, cart management, offer application, multiple payment methods, and automatic invoice generation. The POS is branch-scoped — employees only see products available in their assigned branch.

### 10.5 Analytics Module
Uses MongoDB aggregation pipelines to generate insights: total revenue by branch, daily sales trends, top-selling products, employee performance metrics, and return/defect rates. Results are visualized using Chart.js with interactive charts.

---

## 11. Project Timeline

| Week | Tasks |
|------|-------|
| 1–2 | Requirements analysis, database schema design, environment setup |
| 3–4 | Backend API development (Auth, Branches, Products, Inventory) |
| 5–6 | Backend API development (Sales, Offers, Returns, Defects) |
| 7–8 | Frontend development (Landing, Login, Admin Dashboard) |
| 9–10 | Frontend development (POS, Employee views, Analytics) |
| 11 | Integration testing, bug fixes, performance optimization |
| 12 | Documentation, deployment, presentation preparation |

---

## 12. Expected Outcomes

1. A fully functional multi-branch retail management system demonstrating real-world database design principles.
2. A clean, well-structured MongoDB schema with proper indexing and relationship modeling.
3. A secure, role-based RESTful API with comprehensive CRUD operations.
4. A premium, responsive frontend with analytics dashboards and an intuitive POS system.
5. Documentation of database design decisions, query optimization strategies, and architectural patterns.

---

## 13. References

1. MongoDB Documentation — https://www.mongodb.com/docs/
2. Express.js Guide — https://expressjs.com/en/guide/routing.html
3. Mongoose ODM Documentation — https://mongoosejs.com/docs/
4. Passport.js Strategies — http://www.passportjs.org/docs/
5. Chart.js Documentation — https://www.chartjs.org/docs/
6. OWASP Authentication Guide — https://owasp.org/www-project-web-security-testing-guide/

---

*This project proposal is submitted as part of the coursework requirements for the Database Systems course.*
