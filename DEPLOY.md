# Quick Deployment Guide

## 🚀 Deploy to Railway (Easiest - 5 minutes)

### Step 1: Push to GitHub
1. Create a new repository on GitHub
2. Push your code:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin YOUR_GITHUB_REPO_URL
   git push -u origin main
   ```

### Step 2: Deploy on Railway
1. Go to [railway.app](https://railway.app)
2. Click "Start a New Project"
3. Select "Deploy from GitHub repo"
4. Choose your repository
5. Railway will auto-detect Node.js and deploy
6. Your app will be live! Railway provides a URL like `your-app.railway.app`

**That's it!** Your app is now live and accessible from any browser/device.

---

## 🌐 Deploy to Render (Alternative)

### Step 1: Push to GitHub (same as above)

### Step 2: Deploy on Render
1. Go to [render.com](https://render.com)
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Settings:
   - **Name**: bucket-list-app
   - **Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. Click "Create Web Service"
6. Wait for deployment (2-3 minutes)
7. Your app will be live at `your-app.onrender.com`

---

## 📝 Important Notes

- The database (`bucketlist.db`) will be created automatically on first run
- Sessions will work across browsers on the same domain
- Data persists in the database on the server
- Free tiers on both platforms are available

---

## 🔧 Environment Variables (Optional)

For production, you may want to set:
- `SESSION_SECRET` - A random secret string for session encryption
- `PORT` - Usually auto-set by the platform

---

## ✅ After Deployment

1. Visit your live URL
2. Create an account with any username
3. Start adding items to your bucket list!
4. Your data will sync across all browsers and devices


