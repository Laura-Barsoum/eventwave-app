/**
 * Routes Index
 * 
 * This file serves as the main router configuration for the EventWave application.
 * It imports and configures all route modules and sets up the routing hierarchy.
 * 
 * Route Modules:
 * - /: Home routes (main landing page)
 * - /auth: Authentication routes (login, signup, etc.)
 * - /admin: Admin panel routes (event management, user management)
 * - /api: API endpoints (JSON responses for frontend)
 * - /events: Event-specific routes (browsing, details)
 * - /users: User management routes
 */

const express = require('express');
const router = express.Router();

// Landing page route
router.get('/', (req, res) => {
    res.render('index', {
        theme: req.session.theme || 'light'
    });
});

// Attendee portal route
router.get('/attendee', (req, res) => {
    // Redirect to React app
    res.redirect('http://localhost:5173');
});

module.exports = router; 