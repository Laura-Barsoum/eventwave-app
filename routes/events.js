/**
 * Events Routes
 * 
 * This file handles event-specific functionality for the EventWave application.
 * It manages event browsing, event details, and event-related operations for regular users.
 * 
 * Routes:
 * - GET /: Display all published events
 * - GET /:id: Show detailed view of specific event
 * - GET /category/:category: Filter events by category
 * - GET /search: Search events by keywords
 * - POST /:id/book: Process event booking
 * - GET /featured: Display featured/promoted events
 */

const express = require('express');
const router = express.Router();
const { db, runAsync, getAsync } = require('../db');

// Events page
router.get('/', (req, res) => {
    res.render('events', {
        theme: req.session.theme || 'light',
        user: req.session.user || null,
        error: req.query.error || null
    });
});

// Get all events
router.get('/api/events', (req, res) => {
    db.all(`
        SELECT e.*, c.name as category_name 
        FROM events e 
        JOIN categories c ON e.category_id = c.id 
        ORDER BY e.date ASC
    `, [], (err, events) => {
        if (err) {
            console.error('Error fetching events:', err);
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(events);
    });
});

// Book an event
router.post('/api/book', (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ error: 'Please sign in to book events' });
    }

    const { eventId } = req.body;
    const userId = req.session.user.id;

    db.run(
        'INSERT INTO bookings (user_id, event_id) VALUES (?, ?)',
        [userId, eventId],
        function(err) {
            if (err) {
                console.error('Error booking event:', err);
                return res.status(500).json({ error: 'Database error' });
            }
            res.json({ success: true, message: 'Event booked successfully' });
        }
    );
});

// Get user's bookings
router.get('/api/my-bookings', (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ error: 'Please sign in to view bookings' });
    }

    db.all(`
        SELECT b.*, e.title, e.date, e.venue, c.name as category_name
        FROM bookings b
        JOIN events e ON b.event_id = e.id
        JOIN categories c ON e.category_id = c.id
        WHERE b.user_id = ?
        ORDER BY e.date ASC
    `, [req.session.user.id], (err, bookings) => {
        if (err) {
            console.error('Error fetching bookings:', err);
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(bookings);
    });
});

// Cancel a booking
router.post('/api/cancel-booking', (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ error: 'Please sign in to cancel bookings' });
    }

    const { bookingId } = req.body;
    const userId = req.session.user.id;

    db.run(
        'UPDATE bookings SET status = ? WHERE id = ? AND user_id = ?',
        ['cancelled', bookingId, userId],
        function(err) {
            if (err) {
                console.error('Error cancelling booking:', err);
                return res.status(500).json({ error: 'Database error' });
            }
            res.json({ success: true, message: 'Booking cancelled successfully' });
        }
    );
});

module.exports = router; 