# Deployment Guide

## Prerequisites for Deployment

### 1. **Frontend Configuration** ✅ FIXED
The frontend now automatically detects the environment:
- **Development**: Uses `http://localhost:3000/api`
- **Production**: Uses `${window.location.origin}/api`

### 2. **Backend Environment Variables**
Create a **production** `.env` file on your server:

```env
# Server Configuration
PORT=3000
NODE_ENV=production

# MongoDB Connection (Use MongoDB Atlas or your production DB)
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/branchshop

# JWT Configuration
JWT_SECRET=your-super-secret-production-key-change-this
JWT_EXPIRES_IN=7d

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Production URLs (CHANGE THESE!)
FRONTEND_URL=https://your-frontend-domain.com
BACKEND_URL=https://your-backend-domain.com

# Session Secret
SESSION_SECRET=your-production-session-secret
```

### 3. **Google OAuth Setup**
1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Add **production authorized redirect URI**:
   - `https://your-backend-domain.com/api/auth/google/callback`
3. Add **production authorized JavaScript origins**:
   - `https://your-frontend-domain.com`
   - `https://your-backend-domain.com`

### 4. **MongoDB Database**
- **Development**: `mongodb://localhost:27017/branchshop`
- **Production**: Use **MongoDB Atlas** (free tier available)
  - Create cluster at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
  - Get connection string
  - Update `MONGODB_URI` in production .env

### 5. **CORS Configuration**
The backend already handles CORS for production. Make sure your `FRONTEND_URL` in .env matches your actual frontend domain.

---

## Deployment Options

### **Option A: Deploy to Same Domain (Recommended for beginners)**
Deploy both frontend and backend on the same domain:

**Example with Render/Railway/Heroku:**
1. Frontend: `https://myapp.com` (serves static files)
2. Backend: `https://myapp.com/api` (proxy or subdirectory)

**Benefits:**
- No CORS issues
- Simpler configuration
- Frontend auto-detects API URL

---

### **Option B: Separate Domains**
Deploy frontend and backend separately:

**Example:**
- Frontend: `https://myapp.vercel.app`
- Backend: `https://myapi.railway.app`

**Additional Configuration Needed:**

1. **Update frontend config.js:**
```javascript
const API_BASE_URL = window.location.hostname === 'localhost'
    ? 'http://localhost:3000/api'
    : 'https://myapi.railway.app/api';  // ← Your backend URL
```

2. **Update backend .env:**
```env
FRONTEND_URL=https://myapp.vercel.app
BACKEND_URL=https://myapi.railway.app
```

---

## Recommended Deployment Services

### **Frontend (Static Hosting)**
- ✅ **Vercel** (Free, Easy) - [vercel.com](https://vercel.com)
- ✅ **Netlify** (Free, Easy) - [netlify.com](https://netlify.com)
- ✅ **GitHub Pages** (Free)
- ✅ **Render** (Free)

### **Backend (Node.js Hosting)**
- ✅ **Render** (Free tier) - [render.com](https://render.com)
- ✅ **Railway** (Free trial) - [railway.app](https://railway.app)
- ✅ **Heroku** (Paid) - [heroku.com](https://heroku.com)
- ✅ **DigitalOcean** (Paid, $5/month)

### **Database**
- ✅ **MongoDB Atlas** (Free tier, 512MB) - [mongodb.com/cloud/atlas](https://mongodb.com/cloud/atlas)

---

## Step-by-Step Deployment (Render Example)

### **Deploy Backend to Render:**

1. Push code to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect GitHub repository
4. Configure:
   - **Build Command**: `cd backend && npm install`
   - **Start Command**: `cd backend && node server.js`
   - **Environment Variables**: Add all from production .env
5. Deploy!

### **Deploy Frontend to Vercel:**

1. Go to [vercel.com](https://vercel.com) → New Project
2. Connect GitHub repository
3. Configure:
   - **Root Directory**: `frontend`
   - **Framework**: Other (static site)
4. Deploy!

### **Update Google OAuth:**

1. Add production callback URLs in Google Cloud Console
2. Update environment variables with new domains

---

## Checklist Before Deployment

- [ ] Set `NODE_ENV=production` in backend
- [ ] Use MongoDB Atlas (not localhost)
- [ ] Update `.env` with production URLs
- [ ] Add production OAuth redirect URLs to Google
- [ ] Test on production domain
- [ ] Never commit `.env` file to GitHub (add to `.gitignore`)

---

## Security Notes

⚠️ **IMPORTANT:**
1. **Never commit `.env` file** - Add to `.gitignore`
2. **Change all secrets** in production (JWT_SECRET, SESSION_SECRET)
3. **Use strong passwords** for MongoDB
4. **Enable HTTPS** (most platforms do this automatically)
5. **Restrict MongoDB access** to your backend IP only

---

## Troubleshooting

**"CORS Error" in production:**
- Check `FRONTEND_URL` in backend .env matches exactly
- No trailing slashes in URLs

**"Google OAuth not working":**
- Verify redirect URI in Google Console matches exactly
- Check authorized JavaScript origins

**"Can't connect to database":**
- Verify MongoDB Atlas connection string
- Check IP whitelist (0.0.0.0/0 for development)
- Ensure database user has correct permissions

**"404 on API calls":**
- Check API_BASE_URL in frontend points to correct backend
- Verify backend is running and accessible
