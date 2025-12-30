# Bucket List Application

A simple, clean bucket list/to-do web application with a backend database for persistent storage across browsers and devices.

## Features

- ✅ User authentication with session management
- ✅ Add, edit, and delete bucket list items
- ✅ Mark items as done/undone with persistent checkboxes
- ✅ Dark-themed, modern UI
- ✅ Cross-browser and cross-device data persistence
- ✅ SQLite database for reliable data storage

## Tech Stack

- **Frontend**: HTML, CSS, JavaScript (vanilla)
- **Backend**: Node.js + Express
- **Database**: SQLite
- **Authentication**: Express Sessions

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- npm (comes with Node.js)

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```
   
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

3. **Open your browser:**
   Navigate to `http://localhost:3000`

The database will be automatically created on first run as `bucketlist.db` in the project directory.

## Project Structure

```
.
├── index.html          # Main HTML file
├── styles.css          # CSS styling
├── script.js           # Frontend JavaScript (API client)
├── server.js           # Backend Express server
├── package.json        # Node.js dependencies
├── bucketlist.db       # SQLite database (created automatically)
└── README.md           # This file
```

## API Endpoints

### Authentication
- `POST /api/login` - Login with username
- `POST /api/logout` - Logout current user
- `GET /api/session` - Check current session

### Bucket List Items
- `GET /api/items` - Get all items for current user
- `POST /api/items` - Add new item
- `PATCH /api/items/:id/toggle` - Toggle item done status
- `DELETE /api/items/:id` - Delete item

## Database Schema

### Users Table
- `id` (INTEGER PRIMARY KEY)
- `username` (TEXT UNIQUE)
- `created_at` (DATETIME)

### Bucket Items Table
- `id` (INTEGER PRIMARY KEY)
- `user_id` (INTEGER, FOREIGN KEY)
- `text` (TEXT)
- `done` (INTEGER, 0 or 1)
- `created_at` (DATETIME)
- `updated_at` (DATETIME)

## Deployment

### Deploying to Netlify

For frontend-only deployment (static files), you can use Netlify. However, for the full application with backend, you'll need:

1. **Backend hosting** (Heroku, Railway, Render, etc.)
2. **Update API_BASE_URL** in `script.js` to point to your backend URL
3. **Deploy frontend** to Netlify with the updated API URL

### Environment Variables

For production, update the session secret in `server.js`:
```javascript
secret: process.env.SESSION_SECRET || 'your-secret-key-here'
```

## Future Enhancements

- [ ] User passwords and secure authentication
- [ ] Email verification
- [ ] Item categories/tags
- [ ] Due dates and reminders
- [ ] Item sharing between users
- [ ] Export/import functionality

## License

MIT


