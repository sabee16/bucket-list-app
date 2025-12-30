const express = require('express');
const session = require('express-session');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy (needed for Railway/Heroku/etc.)
app.set('trust proxy', 1);

// Middleware
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'bucket-list-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    name: 'bucketlist.sid', // Custom session name
    cookie: {
        secure: 'auto', // Automatically use secure cookies when on HTTPS
        httpOnly: true,
        sameSite: 'lax', // Helps with cookie delivery
        maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    }
}));

// Serve static files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname)));

// Database initialization
// Use a persistent path that works on Railway and other platforms
const dbPath = process.env.DATABASE_PATH || './bucketlist.db';
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
        console.error('Database path:', dbPath);
    } else {
        console.log('Connected to SQLite database at:', dbPath);
        initializeDatabase();
    }
});

// Initialize database tables
function initializeDatabase() {
    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON', (err) => {
        if (err) {
            console.error('Error enabling foreign keys:', err.message);
        }
    });

    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) {
            console.error('Error creating users table:', err.message);
        } else {
            console.log('Users table ready');
        }
    });

    // Bucket list items table
    db.run(`CREATE TABLE IF NOT EXISTS bucket_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        text TEXT NOT NULL,
        done INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`, (err) => {
        if (err) {
            console.error('Error creating bucket_items table:', err.message);
        } else {
            console.log('Bucket items table ready');
            console.log('Database initialization complete');
        }
    });
}

// ============================================================================
// HEALTH CHECK
// ============================================================================

app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        database: db ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
    });
});

// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================

// Login endpoint
app.post('/api/login', (req, res) => {
    const { username } = req.body;

    if (!username || !username.trim()) {
        return res.status(400).json({ error: 'Username is required' });
    }

    const trimmedUsername = username.trim();

    // Find or create user
    db.get('SELECT id, username FROM users WHERE username = ?', [trimmedUsername], (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }

        if (user) {
            // User exists, set session
            req.session.userId = user.id;
            req.session.username = user.username;
            console.log('Login successful - User ID:', user.id, 'Username:', user.username);
            console.log('Session ID:', req.sessionID);
            res.json({ 
                success: true, 
                user: { id: user.id, username: user.username } 
            });
        } else {
            // Create new user
            db.run('INSERT INTO users (username) VALUES (?)', [trimmedUsername], function(err) {
                if (err) {
                    return res.status(500).json({ error: 'Failed to create user' });
                }

                req.session.userId = this.lastID;
                req.session.username = trimmedUsername;
                console.log('New user created - User ID:', this.lastID, 'Username:', trimmedUsername);
                console.log('Session ID:', req.sessionID);
                res.json({ 
                    success: true, 
                    user: { id: this.lastID, username: trimmedUsername } 
                });
            });
        }
    });
});

// Logout endpoint
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ error: 'Failed to logout' });
        }
        res.json({ success: true });
    });
});

// Check session endpoint
app.get('/api/session', (req, res) => {
    if (req.session.userId) {
        res.json({ 
            loggedIn: true, 
            user: { 
                id: req.session.userId, 
                username: req.session.username 
            } 
        });
    } else {
        res.json({ loggedIn: false });
    }
});

// ============================================================================
// BUCKET LIST ITEMS ROUTES
// ============================================================================

// Middleware to check authentication
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        console.error('Authentication failed - no userId in session');
        console.error('Session data:', req.session);
        return res.status(401).json({ error: 'Authentication required' });
    }
    next();
}

// Get all items for current user
app.get('/api/items', requireAuth, (req, res) => {
    const userId = req.session.userId;

    db.all(
        'SELECT id, text, done, created_at, updated_at FROM bucket_items WHERE user_id = ? ORDER BY created_at DESC',
        [userId],
        (err, items) => {
            if (err) {
                return res.status(500).json({ error: 'Failed to fetch items' });
            }

            // Convert done (integer) to boolean
            const formattedItems = items.map(item => ({
                id: item.id.toString(),
                text: item.text,
                done: item.done === 1,
                createdAt: item.created_at
            }));

            res.json({ items: formattedItems });
        }
    );
});

// Add new item
app.post('/api/items', requireAuth, (req, res) => {
    const userId = req.session.userId;
    const { text } = req.body;

    if (!text || !text.trim()) {
        return res.status(400).json({ error: 'Item text is required' });
    }

    if (!userId) {
        return res.status(401).json({ error: 'User not authenticated' });
    }

    db.run(
        'INSERT INTO bucket_items (user_id, text) VALUES (?, ?)',
        [userId, text.trim()],
        function(err) {
            if (err) {
                console.error('Database error adding item:', err);
                console.error('User ID:', userId);
                console.error('Text:', text);
                return res.status(500).json({ 
                    error: 'Failed to add item',
                    details: process.env.NODE_ENV === 'development' ? err.message : undefined
                });
            }

            res.json({
                success: true,
                item: {
                    id: this.lastID.toString(),
                    text: text.trim(),
                    done: false,
                    createdAt: new Date().toISOString()
                }
            });
        }
    );
});

// Toggle item done status
app.patch('/api/items/:id/toggle', requireAuth, (req, res) => {
    const userId = req.session.userId;
    const itemId = req.params.id;

    // First get the current status
    db.get(
        'SELECT done FROM bucket_items WHERE id = ? AND user_id = ?',
        [itemId, userId],
        (err, item) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }

            if (!item) {
                return res.status(404).json({ error: 'Item not found' });
            }

            const newDoneStatus = item.done === 1 ? 0 : 1;

            db.run(
                'UPDATE bucket_items SET done = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
                [newDoneStatus, itemId, userId],
                (err) => {
                    if (err) {
                        return res.status(500).json({ error: 'Failed to update item' });
                    }

                    res.json({
                        success: true,
                        done: newDoneStatus === 1
                    });
                }
            );
        }
    );
});

// Delete item
app.delete('/api/items/:id', requireAuth, (req, res) => {
    const userId = req.session.userId;
    const itemId = req.params.id;

    db.run(
        'DELETE FROM bucket_items WHERE id = ? AND user_id = ?',
        [itemId, userId],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Failed to delete item' });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: 'Item not found' });
            }

            res.json({ success: true });
        }
    );
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error(err.message);
        }
        console.log('Database connection closed');
        process.exit(0);
    });
});

