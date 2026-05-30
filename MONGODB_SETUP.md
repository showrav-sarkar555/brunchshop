# MongoDB Setup Guide

Your system is currently using **in-memory database** (data gets cleared on restart).

## Option 1: Install MongoDB Locally (Recommended for Development)

### Download & Install:
1. Go to: https://www.mongodb.com/try/download/community
2. Download MongoDB Community Server for Windows
3. Run the installer
4. Choose "Complete" installation
5. Install MongoDB as a Windows Service (check the box)
6. Install MongoDB Compass (GUI tool - optional but helpful)

### After Installation:
MongoDB will start automatically as a Windows service on `localhost:27017`

Your app will automatically detect and connect to it - just restart your backend server!

## Option 2: Use MongoDB Atlas (Free Cloud Database)

### Setup (5 minutes):
1. Go to: https://www.mongodb.com/cloud/atlas/register
2. Create a free account
3. Create a FREE cluster (M0 Sandbox - 512MB storage)
4. Create a database user (username/password)
5. Whitelist your IP address (or use 0.0.0.0/0 for all IPs)
6. Get your connection string (looks like: `mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/branchshop`)

### Configure Your App:
1. Open `backend/.env` file
2. Replace the MONGODB_URI line with:
   ```
   MONGODB_URI=mongodb+srv://your-username:your-password@cluster0.xxxxx.mongodb.net/branchshop
   ```
3. Restart your backend server

## Verify Connection

When you restart the backend, you should see:
- ✅ **Real MongoDB**: `MongoDB Connected: localhost` or `MongoDB Connected: cluster0-xxx.mongodb.net`
- ⚠️ **In-Memory**: `Using in-memory database (data will NOT persist)`

## Current Status

Your app is configured to:
1. Try connecting to real MongoDB first (localhost:27017)
2. If that fails, use in-memory database
3. Data ONLY persists if using real MongoDB or Atlas

## Quick Test

After installing MongoDB, restart your backend:
```bash
cd backend
npm run dev
```

Look for the connection message - it should say "MongoDB Connected" instead of "in-memory database"!
