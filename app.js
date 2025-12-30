// ============================================================================
// DATA PERSISTENCE LAYER
// ============================================================================
// Handles all localStorage operations with user-specific keys
// This layer can be easily replaced with API calls when upgrading to a backend

const DataPersistence = {
    // Get the key for storing current user
    getCurrentUserKey: () => 'bucketlist_current_user',
    
    // Get the key for storing a user's bucket list
    getUserDataKey: (username) => `bucketlist_user_${username}`,
    
    // Save current logged-in user
    saveCurrentUser: (username) => {
        localStorage.setItem(DataPersistence.getCurrentUserKey(), username);
    },
    
    // Get current logged-in user
    getCurrentUser: () => {
        return localStorage.getItem(DataPersistence.getCurrentUserKey());
    },
    
    // Clear current user (logout)
    clearCurrentUser: () => {
        localStorage.removeItem(DataPersistence.getCurrentUserKey());
    },
    
    // Load bucket list for a specific user
    loadUserBucketList: (username) => {
        const key = DataPersistence.getUserDataKey(username);
        const data = localStorage.getItem(key);
        if (data) {
            try {
                return JSON.parse(data);
            } catch (e) {
                console.error('Error parsing user data:', e);
                return [];
            }
        }
        return [];
    },
    
    // Save bucket list for a specific user
    saveUserBucketList: (username, items) => {
        const key = DataPersistence.getUserDataKey(username);
        localStorage.setItem(key, JSON.stringify(items));
    }
};

// ============================================================================
// TASK MANAGEMENT LAYER
// ============================================================================
// Handles all business logic for bucket list items
// This layer can be easily replaced with API calls when upgrading to a backend

const TaskManager = {
    // Get all items for current user
    getItems: (username) => {
        return DataPersistence.loadUserBucketList(username);
    },
    
    // Add a new item
    addItem: (username, text) => {
        const items = TaskManager.getItems(username);
        const newItem = {
            id: Date.now().toString(), // Simple ID generation (can be replaced with UUID)
            text: text.trim(),
            done: false,
            createdAt: new Date().toISOString()
        };
        items.push(newItem);
        DataPersistence.saveUserBucketList(username, items);
        return items;
    },
    
    // Toggle item done/undone status
    toggleItem: (username, itemId) => {
        const items = TaskManager.getItems(username);
        const item = items.find(i => i.id === itemId);
        if (item) {
            item.done = !item.done;
            DataPersistence.saveUserBucketList(username, items);
        }
        return items;
    },
    
    // Delete an item
    deleteItem: (username, itemId) => {
        const items = TaskManager.getItems(username);
        const filteredItems = items.filter(i => i.id !== itemId);
        DataPersistence.saveUserBucketList(username, filteredItems);
        return filteredItems;
    }
};

// ============================================================================
// RENDERING LAYER
// ============================================================================
// Handles all UI updates and DOM manipulation
// This layer can be easily adapted when upgrading to a frontend framework

const Renderer = {
    // Show login screen, hide app screen
    showLoginScreen: () => {
        document.getElementById('login-screen').classList.remove('hidden');
        document.getElementById('app-screen').classList.add('hidden');
        document.getElementById('username-input').value = '';
        document.getElementById('username-input').focus();
    },
    
    // Show app screen, hide login screen
    showAppScreen: (username) => {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('app-screen').classList.remove('hidden');
        document.getElementById('current-username').textContent = username;
        document.getElementById('new-item-input').focus();
    },
    
    // Render the bucket list
    renderBucketList: (items) => {
        const listElement = document.getElementById('bucket-list');
        const emptyMessage = document.getElementById('empty-message');
        
        // Clear existing items
        listElement.innerHTML = '';
        
        if (items.length === 0) {
            emptyMessage.classList.remove('hidden');
        } else {
            emptyMessage.classList.add('hidden');
            
            items.forEach(item => {
                const listItem = document.createElement('li');
                listItem.className = `bucket-item ${item.done ? 'done' : ''}`;
                listItem.dataset.itemId = item.id;
                
                listItem.innerHTML = `
                    <input 
                        type="checkbox" 
                        class="item-checkbox" 
                        ${item.done ? 'checked' : ''}
                        data-item-id="${item.id}"
                    >
                    <span class="item-text">${Renderer.escapeHtml(item.text)}</span>
                    <button class="delete-btn" data-item-id="${item.id}">Delete</button>
                `;
                
                listElement.appendChild(listItem);
            });
        }
    },
    
    // Utility function to escape HTML to prevent XSS
    escapeHtml: (text) => {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// ============================================================================
// LOGIN HANDLING LAYER
// ============================================================================
// Handles user authentication and session management
// This layer can be easily replaced with API calls when upgrading to a backend

const LoginHandler = {
    // Handle user login
    login: (username) => {
        if (!username || !username.trim()) {
            return false;
        }
        
        const trimmedUsername = username.trim();
        DataPersistence.saveCurrentUser(trimmedUsername);
        
        // Initialize empty bucket list if user doesn't exist
        const existingItems = DataPersistence.loadUserBucketList(trimmedUsername);
        if (existingItems.length === 0) {
            DataPersistence.saveUserBucketList(trimmedUsername, []);
        }
        
        return true;
    },
    
    // Handle user logout
    logout: () => {
        DataPersistence.clearCurrentUser();
    },
    
    // Check if user is logged in
    isLoggedIn: () => {
        return DataPersistence.getCurrentUser() !== null;
    },
    
    // Get current logged-in username
    getCurrentUsername: () => {
        return DataPersistence.getCurrentUser();
    }
};

// ============================================================================
// APPLICATION CONTROLLER
// ============================================================================
// Orchestrates all layers and handles user interactions
// This is the main entry point that wires everything together

const App = {
    // Initialize the application
    init: () => {
        // Check if user is already logged in
        const currentUser = LoginHandler.getCurrentUsername();
        if (currentUser) {
            App.loadUserData(currentUser);
        } else {
            Renderer.showLoginScreen();
        }
        
        // Set up event listeners
        App.setupEventListeners();
    },
    
    // Set up all event listeners
    setupEventListeners: () => {
        // Login form submission
        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username-input').value;
            if (LoginHandler.login(username)) {
                App.loadUserData(username);
            }
        });
        
        // Logout button
        document.getElementById('logout-btn').addEventListener('click', () => {
            LoginHandler.logout();
            Renderer.showLoginScreen();
        });
        
        // Add item form submission
        document.getElementById('add-item-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const input = document.getElementById('new-item-input');
            const text = input.value;
            
            if (text.trim()) {
                const username = LoginHandler.getCurrentUsername();
                TaskManager.addItem(username, text);
                input.value = '';
                App.loadUserData(username);
            }
        });
        
        // Delegate event handling for dynamic elements (checkboxes and delete buttons)
        document.getElementById('bucket-list').addEventListener('click', (e) => {
            const itemId = e.target.dataset.itemId;
            if (!itemId) return;
            
            const username = LoginHandler.getCurrentUsername();
            
            // Handle checkbox toggle
            if (e.target.classList.contains('item-checkbox')) {
                TaskManager.toggleItem(username, itemId);
                App.loadUserData(username);
            }
            
            // Handle delete button
            if (e.target.classList.contains('delete-btn')) {
                TaskManager.deleteItem(username, itemId);
                App.loadUserData(username);
            }
        });
    },
    
    // Load and display user data
    loadUserData: (username) => {
        const items = TaskManager.getItems(username);
        Renderer.showAppScreen(username);
        Renderer.renderBucketList(items);
    }
};

// ============================================================================
// START APPLICATION
// ============================================================================

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', App.init);
} else {
    App.init();
}

localStorage.getItem('bucketlist_user_sai@16')