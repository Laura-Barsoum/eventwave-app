/**
 * Home Routes
 * 
 * This file handles the main home page and landing routes for the EventWave application.
 * It provides the initial entry point for users and displays the main application interface.
 * 
 * Routes:
 * - GET /: Main home page with event listings and user dashboard
 * - GET /home: Alternative home page route
 */

const express = require('express');
const router = express.Router();

// Home route - Landing page for choosing admin/attendee
router.get('/', (req, res) => {
    // Validate theme parameter
    const themeParam = req.query.theme;
    let theme = 'light'; // Default theme
    
    // Only set theme if it's a valid value
    if (themeParam === 'dark' || themeParam === 'light') {
        theme = themeParam;
        // Set theme in session if it's valid
        req.session.theme = themeParam;
    }
    
    const error = req.query.error || null;
    
    // Render the landing page
    res.render('index', {
        theme: theme,
        user: req.session?.user || null,
        error: error,
        title: 'Welcome to Eventwave'
    });
});

module.exports = router; 