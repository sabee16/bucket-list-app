// ============================================================================
// API CLIENT LAYER
// ============================================================================
// Handles all API communication with the backend server
// This layer abstracts the HTTP requests and can be easily modified for different backends

const API_BASE_URL = window.location.origin; // Use same origin as the page

const ApiClient = {
    // Make API request with credentials (for session cookies)
    request: async (endpoint, options = {}) => {
        const url = `${API_BASE_URL}${endpoint}`;
        const config = {
            ...options,
            credentials: 'include', // Include cookies for session management
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'API request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    // Check current session
    checkSession: async () => {
        return await ApiClient.request('/api/session');
    },

    // Login user
    login: async (username) => {
        return await ApiClient.request('/api/login', {
            method: 'POST',
            body: JSON.stringify({ username })
        });
    },

    // Logout user
    logout: async () => {
        return await ApiClient.request('/api/logout', {
            method: 'POST'
        });
    },

    // Get all bucket list items
    getItems: async () => {
        const response = await ApiClient.request('/api/items');
        return response.items || [];
    },

    // Add new item
    addItem: async (text) => {
        const response = await ApiClient.request('/api/items', {
            method: 'POST',
            body: JSON.stringify({ text })
        });
        return response.item;
    },

    // Toggle item done status
    toggleItem: async (itemId) => {
        const response = await ApiClient.request(`/api/items/${itemId}/toggle`, {
            method: 'PATCH'
        });
        return response.done;
    },

    // Delete item
    deleteItem: async (itemId) => {
        return await ApiClient.request(`/api/items/${itemId}`, {
            method: 'DELETE'
        });
    }
};

// ============================================================================
// TASK MANAGEMENT LAYER
// ============================================================================
// Handles all business logic for bucket list items
// Now uses API calls instead of localStorage

const TaskManager = {
    // Get all items for current user
    getItems: async () => {
        try {
            return await ApiClient.getItems();
        } catch (error) {
            console.error('Failed to fetch items:', error);
            return [];
        }
    },
    
    // Add a new item
    addItem: async (text) => {
        try {
            const result = await ApiClient.addItem(text);
            return { success: true, result };
        } catch (error) {
            console.error('Failed to add item:', error);
            return { success: false, error: error.message || 'Unknown error' };
        }
    },
    
    // Toggle item done/undone status
    toggleItem: async (itemId) => {
        try {
            await ApiClient.toggleItem(itemId);
            return true;
        } catch (error) {
            console.error('Failed to toggle item:', error);
            return false;
        }
    },
    
    // Delete an item
    deleteItem: async (itemId) => {
        try {
            await ApiClient.deleteItem(itemId);
            return true;
        } catch (error) {
            console.error('Failed to delete item:', error);
            return false;
        }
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
// Now uses API calls with server-side sessions

const LoginHandler = {
    currentUser: null, // Cache current user info

    // Handle user login
    login: async (username) => {
        if (!username || !username.trim()) {
            return false;
        }

        try {
            const response = await ApiClient.login(username.trim());
            if (response.success) {
                LoginHandler.currentUser = response.user;
                return true;
            }
            return false;
        } catch (error) {
            console.error('Login failed:', error);
            return false;
        }
    },
    
    // Handle user logout
    logout: async () => {
        try {
            await ApiClient.logout();
            LoginHandler.currentUser = null;
            return true;
        } catch (error) {
            console.error('Logout failed:', error);
            return false;
        }
    },
    
    // Check if user is logged in and get session info
    checkSession: async () => {
        try {
            const response = await ApiClient.checkSession();
            if (response.loggedIn) {
                LoginHandler.currentUser = response.user;
                return true;
            }
            LoginHandler.currentUser = null;
            return false;
        } catch (error) {
            console.error('Session check failed:', error);
            LoginHandler.currentUser = null;
            return false;
        }
    },
    
    // Get current logged-in username
    getCurrentUsername: () => {
        return LoginHandler.currentUser ? LoginHandler.currentUser.username : null;
    }
};

// ============================================================================
// APPLICATION CONTROLLER
// ============================================================================
// Orchestrates all layers and handles user interactions
// This is the main entry point that wires everything together

const App = {
    // Initialize the application
    init: async () => {
        // Check if user is already logged in via session
        const isLoggedIn = await LoginHandler.checkSession();
        if (isLoggedIn) {
            await App.loadUserData();
        } else {
            Renderer.showLoginScreen();
        }
        
        // Set up event listeners
        App.setupEventListeners();
    },
    
    // Set up all event listeners
    setupEventListeners: () => {
        // Login form submission
        document.getElementById('login-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username-input').value;
            const success = await LoginHandler.login(username);
            if (success) {
                await App.loadUserData();
            } else {
                alert('Login failed. Please try again.');
            }
        });
        
        // Logout button
        document.getElementById('logout-btn').addEventListener('click', async () => {
            await LoginHandler.logout();
            Renderer.showLoginScreen();
        });
        
        // Add item form submission
        document.getElementById('add-item-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = document.getElementById('new-item-input');
            const text = input.value;
            
            if (text.trim()) {
                const result = await TaskManager.addItem(text);
                if (result.success) {
                    input.value = '';
                    await App.loadUserData();
                } else {
                    const errorMsg = result.error || 'Failed to add item. Please try again.';
                    alert(`Failed to add item: ${errorMsg}`);
                    console.error('Add item error:', result);
                }
            }
        });
        
        // Delegate event handling for dynamic elements (checkboxes and delete buttons)
        document.getElementById('bucket-list').addEventListener('click', async (e) => {
            const itemId = e.target.dataset.itemId;
            if (!itemId) return;
            
            // Handle checkbox toggle
            if (e.target.classList.contains('item-checkbox')) {
                const success = await TaskManager.toggleItem(itemId);
                if (success) {
                    await App.loadUserData();
                } else {
                    alert('Failed to update item. Please try again.');
                }
            }
            
            // Handle delete button
            if (e.target.classList.contains('delete-btn')) {
                const success = await TaskManager.deleteItem(itemId);
                if (success) {
                    await App.loadUserData();
                } else {
                    alert('Failed to delete item. Please try again.');
                }
            }
        });
    },
    
    // Load and display user data
    loadUserData: async () => {
        const username = LoginHandler.getCurrentUsername();
        if (!username) {
            Renderer.showLoginScreen();
            return;
        }

        const items = await TaskManager.getItems();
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

