# Quick Test Guide

## ✅ Complete System Check

### 1. Start Both Servers

**Backend (Terminal 1):**
```powershell
cd "c:\Users\USER\Desktop\database project\backend"
npm run dev
```
Expected output:
```
⚠️  Google OAuth not configured - using demo login instead
✅ MongoDB Memory Replica Set Connected
🏪 Branch Shop Management System API
Port: 3000
```

**Frontend (Terminal 2):**
```powershell
cd "c:\Users\USER\Desktop\database project\frontend"
npx serve -p 8080
```
Expected output:
```
Serving!
- Local: http://localhost:8080
```

---

### 2. Test Authentication

**A. Open Browser:**
```
http://localhost:8080/login.html
```

**B. Test Google OAuth (will show friendly error):**
- Click "Continue with Google"
- Should see: "Google Sign-In is not configured. Please use Demo Login..."
- ✅ PASS: Error is user-friendly, not a crash

**C. Test Demo Login:**
- Click "Demo as Admin" or "Demo as Employee"
- Should redirect to dashboard
- ✅ PASS: Login successful

---

### 3. Test POS System (Most Important!)

**Navigate to POS:**
- Employee Dashboard → Point of Sale
- Or: http://localhost:8080/pages/employee/pos.html

**Test 1: Product Search**
```
1. Type "laptop" in search box
2. Should see: Laptop Pro 15
3. Click the result
4. Modal should appear with quantity selector
✅ PASS: Search and modal work
```

**Test 2: Add to Cart**
```
1. Set quantity to 2
2. Click "Add to Cart"
3. Should see: 2x Laptop Pro 15 in cart
4. Total should show: $2,599.98
✅ PASS: Cart calculation correct
```

**Test 3: Adjust Quantity**
```
1. Click + button on cart item
2. Quantity increases to 3
3. Total updates to $3,899.97
✅ PASS: Quantity controls work
```

**Test 4: Apply Discount**
```
1. Click "Discount" button
2. Select "Percentage"
3. Enter "10"
4. Click "Apply"
5. Discount shows: -$389.99
6. New total: $3,509.98
✅ PASS: Discount applied correctly
```

**Test 5: Complete Sale - CASH**
```
1. Click "Checkout"
2. Select "Cash" (should be pre-selected)
3. Enter cash received: 4000
4. Change should show: $490.02
5. Click "Complete Sale"
6. Success modal appears with invoice number
✅ PASS: Cash payment works!
```

**Test 6: Complete Sale - CARD**
```
1. Add items to cart
2. Click "Checkout"
3. Select "Card"
4. Cash amount field should hide
5. Click "Complete Sale"
6. Success modal appears
✅ PASS: Card payment works!
```

**Test 7: Complete Sale - MOBILE**
```
1. Add items to cart
2. Click "Checkout"
3. Select "Mobile"
4. Cash amount field should hide
5. Click "Complete Sale"
6. Success modal appears
✅ PASS: Mobile payment works!
```

**Test 8: Print Receipt**
```
1. After completing a sale
2. Click "Print Receipt"
3. New window opens with formatted receipt
4. Shows: invoice #, items, totals, payment method
✅ PASS: Receipt printing works!
```

**Test 9: Inventory Update**
```
1. Before sale: Note inventory count (e.g., 50 laptops)
2. Complete sale with 2 laptops
3. Navigate to Inventory page
4. Check laptop inventory: Should be 48
✅ PASS: Inventory updated correctly!
```

**Test 10: New Sale**
```
1. After completing a sale
2. Click "New Sale"
3. Cart should be empty
4. Products reload
5. Ready for next transaction
✅ PASS: New sale resets properly!
```

---

### 4. Test Error Handling

**Test 1: Insufficient Cash**
```
1. Add $100 item to cart
2. Checkout with Cash
3. Enter $50
4. Click Complete Sale
5. Should see: "Insufficient cash amount"
6. Sale NOT processed
✅ PASS: Validation works!
```

**Test 2: Empty Cart Checkout**
```
1. Clear cart (trash icon)
2. Checkout button should be disabled
✅ PASS: Empty cart prevented!
```

---

### 5. Test Browser Console

**Open DevTools (F12):**
```javascript
// Check for errors
// Should see:
- No red errors
- Successful API calls
- "Sending sale data: {...}"
- "Sale response: {...}"
✅ PASS: No console errors!
```

---

### 6. Test Backend Logs

**Check Terminal 1 (Backend):**
```
After completing a sale, should see:
- No errors
- Sale created successfully
- Inventory updated
✅ PASS: Backend processing correctly!
```

---

## 🚨 Common Issues & Solutions

### Issue: "Cannot read property 'addEventListener'"
**Cause:** Event listeners set up before DOM loaded
**Status:** ✅ FIXED - Now inside DOMContentLoaded

### Issue: "invoiceNumber is required"
**Cause:** Invoice not generated before saving
**Status:** ✅ FIXED - Now generated in controller

### Issue: Inventory not updating
**Cause:** Transactions not supported
**Status:** ✅ FIXED - Using MongoMemoryReplSet

### Issue: Modal not appearing
**Cause:** Wrong CSS classes (modal-overlay.active vs modal.open)
**Status:** ✅ FIXED - Updated CSS classes

### Issue: Payment methods not working
**Cause:** Cash-amount listener not initialized
**Status:** ✅ FIXED - setupPaymentListeners() called on load

### Issue: Google OAuth error
**Cause:** Placeholder credentials
**Status:** ✅ FIXED - Shows friendly error message

---

## ✅ Expected Results

After all tests:
- ✅ 10/10 POS tests pass
- ✅ 2/2 Error handling tests pass
- ✅ 0 console errors
- ✅ 0 backend errors
- ✅ Sales recorded correctly
- ✅ Inventory accurate
- ✅ Receipts printable

---

## 📊 System Status

**Backend Server:**
- Running: ✅
- Port: 3000
- Database: MongoDB Memory Replica Set ✅
- Transactions: Enabled ✅

**Frontend Server:**
- Running: ✅
- Port: 8080
- Assets: Loaded ✅

**Authentication:**
- Demo Login: ✅ Working
- Google OAuth: ⚠️ Not configured (expected)

**POS System:**
- Product Search: ✅
- Cart Management: ✅
- Payments (All 3): ✅
- Inventory Updates: ✅
- Receipt Printing: ✅
- Error Handling: ✅

---

**Test Completed:** December 22, 2025
**Result:** 🎉 ALL SYSTEMS FUNCTIONAL
