/**
 * API Routes
 * 
 * This file provides RESTful API endpoints for the EventWave application.
 * It handles AJAX requests from the frontend, including event data, booking operations,
 * and real-time updates. These endpoints support both the EJS and React frontends.
 * 
 * Routes:
 * - GET /events: Retrieve all published events (JSON)
 * - GET /events/:id: Get specific event details (JSON)
 * - POST /events/:id/book: Create new booking via API
 * - GET /user-bookings: Get current user's booking history (JSON)
 * - GET /recommendations: Get AI-powered event recommendations (JSON)
 * - POST /contact: Handle contact form submissions
 * - GET /search: Search events by title, location, or category
 * - GET /categories: Get all event categories (JSON)
 */

const express = require('express');
const router = express.Router();

// Authentication middleware
const isAuthenticated = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/auth/signin?portal=user&redirect=' + encodeURIComponent(req.originalUrl));
    }
    next();
};

// API status endpoint
router.get('/status', (req, res) => {
    res.json({ status: 'ok', message: 'Server is running' });
});

// Auth status endpoint
router.get('/auth/me', (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ error: 'Not authenticated' });
    }
    res.json({
        id: req.session.user.id,
        name: req.session.user.name,
        email: req.session.user.email,
        role: req.session.user.role
    });
});

// Site settings endpoint
router.get('/settings', async (req, res) => {
    try {
        const { getAsync } = require('../db');
        const settings = await getAsync('SELECT * FROM site_settings LIMIT 1');
        
        if (!settings) {
            // Return default settings if none exist
            return res.json({
                site_name: 'Eventwave',
                site_description: 'Your complete event management platform',
                contact_email: 'contact@eventwave.com',
                max_tickets_per_booking: 10,
                booking_deadline_hours: 24,
                primary_color: '#f97316',
                secondary_color: '#9333ea'
            });
        }
        
        res.json(settings);
    } catch (error) {
        console.error('Error fetching site settings:', error);
        // Return default settings on error
        res.json({
            site_name: 'Eventwave',
            site_description: 'Your complete event management platform',
            contact_email: 'contact@eventwave.com',
            max_tickets_per_booking: 10,
            booking_deadline_hours: 24,
            primary_color: '#f97316',
            secondary_color: '#9333ea'
        });
    }
});

// Events endpoint
router.get('/events', (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    const query = `
        SELECT 
          e.id,
          e.title,
          e.description,
          e.event_date,
          e.location,
          e.venue,
          e.full_price_tickets,
          e.full_price,
          e.concession_tickets,
          e.concession_price,
          e.status,
          e.organiser_id,
          e.published_at,
          e.created_at,
          e.updated_at,
          GROUP_CONCAT(json_object(
            'id', t.id,
            'name', t.name,
            'price', t.price,
            'quantity', t.quantity,
            'available', t.quantity - COALESCE((
              SELECT SUM(b.quantity)
              FROM bookings b
              WHERE b.ticket_type_id = t.id
            ), 0)
          )) as ticket_types
        FROM events e
        LEFT JOIN ticket_types t ON e.id = t.event_id
        WHERE e.published_at IS NOT NULL
        GROUP BY e.id
        ORDER BY e.event_date ASC
    `;

    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Error fetching events:', err);
            return res.status(500).json({ error: 'Failed to fetch events' });
        }

        // Process the results to parse ticket_types JSON
        const events = rows.map(row => ({
            ...row,
            ticket_types: row.ticket_types ? JSON.parse(`[${row.ticket_types}]`) : [],
            date: row.event_date // Ensure date field is present
        }));

        res.json(events);
    });
});

// Single event endpoint
router.get('/events/:id', (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    const query = `
        SELECT e.*, 
               GROUP_CONCAT(json_object(
                   'id', t.id,
                   'name', t.name,
                   'price', t.price,
                   'quantity', t.quantity
               )) as ticket_types
        FROM events e
        LEFT JOIN ticket_types t ON e.id = t.event_id
        WHERE e.id = ? AND e.published_at IS NOT NULL
        GROUP BY e.id
    `;

    db.get(query, [req.params.id], (err, row) => {
        if (err) {
            console.error('Error fetching event:', err);
            return res.status(500).json({ error: 'Failed to fetch event' });
        }

        if (!row) {
            return res.status(404).json({ error: 'Event not found' });
        }

        // Process the result to parse ticket_types JSON
        const event = {
            ...row,
            ticket_types: row.ticket_types ? JSON.parse(`[${row.ticket_types}]`) : [],
            date: row.event_date // Ensure date field is present
        };

        res.json(event);
    });
});

// Add booking route
router.post('/events/:id/book', isAuthenticated, (req, res) => {
    const { attendee_name, tickets } = req.body;
    const eventId = req.params.id;
    const userId = req.session.user.id;

    if (!attendee_name || !tickets || !Array.isArray(tickets) || tickets.length === 0) {
        return res.status(400).json({ error: 'Please provide your name and at least one ticket selection.' });
    }

    // Fetch event and ticket types for validation and price calculation
    db.get('SELECT * FROM events WHERE id = ? AND status = "published"', [eventId], (err, event) => {
        if (err || !event) {
            return res.status(400).json({ error: 'Event not found or not available.' });
        }

        db.all('SELECT * FROM ticket_types WHERE event_id = ?', [eventId], (err, ticketTypes) => {
            if (err) {
                return res.status(400).json({ error: 'Could not fetch ticket types.' });
            }

            // Validate and prepare bookings
            const bookings = [];
            let totalPrice = 0;
            for (const ticket of tickets) {
                const type = ticketTypes.find(t => t.id == ticket.ticket_type_id);
                if (!type) {
                    return res.status(400).json({ error: 'Invalid ticket type selected.' });
                }
                if (ticket.quantity < 1 || ticket.quantity > type.quantity) {
                    return res.status(400).json({ error: 'Invalid ticket quantity.' });
                }
                totalPrice += type.price * ticket.quantity;
                bookings.push({
                    user_id: userId,
                    event_id: eventId,
                    ticket_type_id: type.id,
                    quantity: ticket.quantity,
                    total_price: type.price * ticket.quantity
                });
            }

            // Insert bookings
            const insertBooking = (booking, cb) => {
                db.run(
                    'INSERT INTO bookings (user_id, event_id, ticket_type_id, quantity, total_price) VALUES (?, ?, ?, ?, ?)',
                    [booking.user_id, booking.event_id, booking.ticket_type_id, booking.quantity, booking.total_price],
                    cb
                );
            };

            let completed = 0;
            let hasError = false;
            for (const booking of bookings) {
                insertBooking(booking, (err) => {
                    if (err && !hasError) {
                        hasError = true;
                        return res.status(500).json({ error: 'Failed to create booking.' });
                    }
                    completed++;
                    if (completed === bookings.length && !hasError) {
                        return res.json({ success: true, message: 'Booking successful!' });
                    }
                });
            }
        });
    });
});

module.exports = router; 