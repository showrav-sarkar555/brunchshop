# Quick Share Guide - Using Ngrok

## Option 1: Ngrok (Fastest for Demo/Testing)

### Step 1: Install Ngrok
1. Download from: https://ngrok.com/download
2. Unzip and place `ngrok.exe` in any folder
3. (Optional) Sign up for free account at ngrok.com for longer sessions

### Step 2: Start Your Servers
Make sure both servers are running:
- Backend: http://localhost:3000
- Frontend: http://localhost:8080

### Step 3: Create Tunnels

**Terminal 1 - Backend:**
```powershell
ngrok http 3000
```
You'll get a URL like: `https://abc123.ngrok.io`

**Terminal 2 - Frontend:**
```powershell
ngrok http 8080
```
You'll get a URL like: `https://xyz789.ngrok.io`

### Step 4: Update Configuration

**Update frontend config:**
Open: `frontend/js/config.js`

Change:
```javascript
const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000/api'
    : 'https://abc123.ngrok.io/api';  // ← Your ngrok backend URL
```

**Update backend .env:**
```env
FRONTEND_URL=https://xyz789.ngrok.io
BACKEND_URL=https://abc123.ngrok.io
```

### Step 5: Restart Backend
Stop and restart the backend server for changes to take effect.

### Step 6: Share the Link!
Send them: `https://xyz789.ngrok.io`

**Demo Login Credentials to Share:**
- Demo Admin: Click "Demo as Admin" button
- Demo Employee: Click "Demo as Employee" button
- Or use: rimu@branchshop.com / password123

⚠️ **Note:** 
- Free ngrok URLs expire when you close the terminal
- URLs change each time you restart ngrok
- Google OAuth won't work (use Demo Login instead)

---

## Option 2: Deploy Online (Permanent Link)

### Quick Deploy to Render + Vercel (30 minutes)

**A. Deploy Backend to Render:**
1. Push code to GitHub
2. Go to render.com → New Web Service
3. Connect repo, set:
   - Root: `backend`
   - Build: `npm install`
   - Start: `node server.js`
4. Add environment variables
5. Get URL: `https://yourapp.onrender.com`

**B. Deploy Frontend to Vercel:**
1. Go to vercel.com → New Project
2. Connect repo
3. Root: `frontend`
4. Deploy
5. Get URL: `https://yourapp.vercel.app`

**C. Update Config:**
Update frontend config with backend URL
Restart both services

**Share:** `https://yourapp.vercel.app`

---

## Option 3: Share Access to Your Computer (Not Recommended)

Use TeamViewer/AnyDesk to let them access your computer.

⚠️ Security risk - not recommended for strangers.

---

## Recommended: Option 1 (Ngrok)

**Pros:**
✅ Takes 5 minutes
✅ No deployment needed
✅ Works with localhost
✅ Perfect for demos

**Cons:**
❌ Temporary (link expires)
❌ Google OAuth won't work (use Demo Login)
❌ New URL each restart

---

## For Your Case:

Since you want them to test with **demo login**, use **Ngrok**!

They can test:
- Click "Demo as Admin" - Full admin access
- Click "Demo as Employee" - Employee access
- All features work except Google Sign-in

