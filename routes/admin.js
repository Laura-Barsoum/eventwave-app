/**
 * Admin Routes
 * 
 * This file handles all administrative functionality for the EventWave application.
 * It provides event management, user management, site settings, and admin dashboard features.
 * Only users with 'admin' role can access these routes.
 * 
 * Routes:
 * - GET /: Admin dashboard with overview statistics
 * - GET /events: List all events for admin management
 * - GET /events/new: Display form to create new event
 * - POST /events/new: Process new event creation
 * - GET /events/:id/edit: Display form to edit existing event
 * - POST /events/:id/edit: Process event updates
 * - POST /events/:id/delete: Delete an event
 * - GET /bookings: View all user bookings
 * - GET /users: Manage user accounts
 * - GET /settings: Site configuration settings
 * - POST /settings: Update site settings
 * - GET /reports: Generate booking and revenue reports
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated, isAdmin } = require('../middleware/auth');
const { runAsync, getAsync, allAsync } = require('../db');

// Ensure all required tables exist
async function ensureTables() {
    try {
        // Helper function to check if a column exists
        async function columnExists(tableName, columnName) {
            try {
                const result = await allAsync(`PRAGMA table_info(${tableName})`);
                return result.some(col => col.name === columnName);
            } catch (error) {
                console.log(`Error checking column ${columnName} in ${tableName}:`, error.message);
                return false;
            }
        }

        // Create site_settings table if it doesn't exist
        await runAsync(`
            CREATE TABLE IF NOT EXISTS site_settings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                site_name TEXT NOT NULL DEFAULT 'Eventwave',
                site_description TEXT NOT NULL DEFAULT 'Your event management platform',
                contact_email TEXT NOT NULL DEFAULT 'admin@eventwave.com',
                max_tickets_per_booking INTEGER DEFAULT 10,
                booking_deadline_hours INTEGER DEFAULT 24,
                primary_color TEXT DEFAULT '#f97316',
                secondary_color TEXT DEFAULT '#9333ea',
                featured_event_id INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create events table if it doesn't exist
        await runAsync(`
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                location TEXT,
                venue TEXT,
                full_price_tickets INTEGER DEFAULT 0,
                full_price REAL DEFAULT 0,
                concession_tickets INTEGER DEFAULT 0,
                concession_price REAL DEFAULT 0,
                status TEXT DEFAULT 'draft',
                organiser_id INTEGER NOT NULL,
                event_date DATETIME,
                published_at DATETIME,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Add location and venue columns if they don't exist (for existing databases)
        if (!(await columnExists('events', 'location'))) {
            try {
                await runAsync('ALTER TABLE events ADD COLUMN location TEXT');
                console.log('Added location column to events table');
            } catch (error) {
                console.log('Error adding location column:', error.message);
            }
        } else {
            console.log('Location column already exists in events table');
        }
        
        if (!(await columnExists('events', 'venue'))) {
            try {
                await runAsync('ALTER TABLE events ADD COLUMN venue TEXT');
                console.log('Added venue column to events table');
            } catch (error) {
                console.log('Error adding venue column:', error.message);
            }
        } else {
            console.log('Venue column already exists in events table');
        }

        // Create bookings table if it doesn't exist
        await runAsync(`
            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                full_price_tickets INTEGER DEFAULT 0,
                concession_tickets INTEGER DEFAULT 0,
                total_price REAL NOT NULL,
                status TEXT DEFAULT 'pending',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (event_id) REFERENCES events(id),
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        `);

        // Insert default site settings if none exist
        const settings = await getAsync('SELECT * FROM site_settings LIMIT 1');
        if (!settings) {
            await runAsync(`
                INSERT INTO site_settings (
                    site_name,
                    site_description,
                    contact_email,
                    max_tickets_per_booking,
                    booking_deadline_hours,
                    primary_color,
                    secondary_color
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [
                'Eventwave',
                'Your event management platform',
                'admin@eventwave.com',
                10,
                24,
                '#f97316',
                '#9333ea'
            ]);
            console.log('Created default site settings');
        }

        // Insert sample events if none exist
        const events = await allAsync('SELECT * FROM events LIMIT 1');
        if (!events || events.length === 0) {
            await runAsync(`
                INSERT INTO events (
                    title, 
                    description, 
                    location,
                    venue,
                    event_date, 
                    full_price_tickets,
                    full_price,
                    concession_tickets,
                    concession_price,
                    status,
                    organiser_id,
                    created_at,
                    updated_at
                ) VALUES 
                ('Summer Music Festival', 'A three-day music festival featuring top artists from around the world.', 'London', 'Hyde Park', '2024-07-15', 100, 199.99, 50, 149.99, 'draft', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
                ('Tech Conference 2024', 'Annual technology conference with workshops and networking opportunities.', 'Manchester', 'Manchester Central', '2024-06-20', 200, 299.99, 100, 249.99, 'draft', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
                ('Art Exhibition', 'Contemporary art exhibition showcasing local and international artists.', 'Birmingham', 'Birmingham Museum & Art Gallery', '2024-08-05', 50, 49.99, 25, 39.99, 'draft', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
                ('Food & Wine Festival', 'Taste the best local cuisine and wines from renowned chefs.', 'Liverpool', 'Albert Dock', '2024-09-10', 150, 79.99, 75, 59.99, 'draft', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
                ('Jazz Night', 'An evening of smooth jazz with live performances.', 'Leeds', 'Leeds Town Hall', '2024-07-25', 80, 35.99, 40, 25.99, 'draft', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            `);
            console.log('Created sample events');
        }

        console.log('All required tables and settings are in place');
    } catch (error) {
        console.error('Error ensuring tables:', error);
    }
}

// Call the function when the router is initialized
ensureTables();

// Auto-login admin route
router.post('/login', async (req, res) => {
    try {
        // Auto-login as admin
        const adminUser = {
            id: 1,
            name: 'Admin',
            role: 'admin'
        };
        
        // Set session
        req.session.user = adminUser;
        
        // Redirect to admin dashboard
        res.redirect('/admin');
    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).send('Something went wrong. Please try again.');
    }
});

// Admin dashboard route
router.get('/', isAdmin, async (req, res) => {
    try {
        // Get total events
        const totalEvents = await getAsync('SELECT COUNT(*) as count FROM events');
        
        // Get total bookings
        const totalBookings = await getAsync('SELECT COUNT(*) as count FROM bookings');
        
        // Get total revenue
        const totalRevenue = await getAsync('SELECT SUM(total_price) as total FROM bookings');
        
        // Get recent events
        const recentEvents = await allAsync(`
            SELECT e.*, 
                   COUNT(b.id) as booking_count,
                   SUM(b.total_price) as total_revenue
            FROM events e
            LEFT JOIN bookings b ON e.id = b.event_id
            GROUP BY e.id
            ORDER BY e.event_date DESC
            LIMIT 5
        `);
        
        // Get recent bookings
        const recentBookings = await allAsync(`
            SELECT 
                b.id,
                e.title as event_title,
                e.event_date,
                SUM(b.quantity) as total_tickets,
                SUM(b.total_price) as total_price,
                MAX(b.created_at) as created_at
            FROM bookings b
            JOIN events e ON b.event_id = e.id
            GROUP BY b.id, e.title, e.event_date
            ORDER BY created_at DESC
            LIMIT 5
        `);

        res.render('admin/dashboard', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            stats: {
                totalEvents: totalEvents.count,
                totalBookings: totalBookings.count,
                totalRevenue: totalRevenue.total || 0
            },
            recentEvents,
            recentBookings
        });
    } catch (error) {
        console.error('Error loading admin dashboard:', error);
        res.status(500).render('error', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            message: 'Error loading admin portal',
            error: error.message
        });
    }
});

// Create new event from dashboard
router.post('/events/create', isAuthenticated, isAdmin, async (req, res) => {
    try {
        const { 
            title, 
            description, 
            full_price_tickets, 
            full_price, 
            concession_tickets, 
            concession_price,
            event_date,
            status 
        } = req.body;
        
        // Validate input
        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: 'Title and description are required'
            });
        }

        // Create new event
        const result = await runAsync(
            `INSERT INTO events (
                title, 
                description, 
                full_price_tickets, 
                full_price, 
                concession_tickets, 
                concession_price, 
                status, 
                organiser_id, 
                event_date, 
                created_at, 
                updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
            [
                title, 
                description, 
                full_price_tickets || 0, 
                full_price || 0, 
                concession_tickets || 0, 
                concession_price || 0, 
                status || 'draft', 
                req.session.user.id, 
                event_date || new Date().toISOString()
            ]
        );

        // Set flash message
        req.session.flash = {
            type: 'success',
            message: 'Event created successfully'
        };

        res.json({
            success: true,
            eventId: result.lastID,
            message: 'Event created successfully'
        });
    } catch (error) {
        console.error('Error creating event:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating event: ' + error.message
        });
    }
});

// Update event status from dashboard
router.post('/events/:id/status', isAuthenticated, isAdmin, async (req, res) => {
    try {
        const { status } = req.body;
        
        // Validate status
        if (!['draft', 'published', 'deleted'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status'
            });
        }

        // Get current event status
        const currentEvent = await getAsync('SELECT * FROM events WHERE id = ?', [req.params.id]);
        if (!currentEvent) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Update event status with transaction
        await runAsync('BEGIN TRANSACTION');
        try {
            await runAsync(
                `UPDATE events 
                SET status = ?,
                    published_at = CASE 
                        WHEN ? = 'published' AND status != 'published' THEN CURRENT_TIMESTAMP 
                        ELSE published_at 
                    END,
                    updated_at = CURRENT_TIMESTAMP 
                WHERE id = ?`,
                [status, status, req.params.id]
            );

            // Verify the update
            const updatedEvent = await getAsync('SELECT * FROM events WHERE id = ?', [req.params.id]);
            if (!updatedEvent || updatedEvent.status !== status) {
                throw new Error('Failed to update event status');
            }

            await runAsync('COMMIT');

            // Set flash message
            req.session.flash = {
                type: 'success',
                message: `Event ${status} successfully`
            };

            res.json({
                success: true,
                message: `Event ${status} successfully`,
                event: updatedEvent
            });
        } catch (error) {
            await runAsync('ROLLBACK');
            throw error;
        }
    } catch (error) {
        console.error('Error updating event status:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating event status: ' + error.message
        });
    }
});

// Admin settings route
router.get('/settings', isAdmin, async (req, res) => {
    try {
        const settings = await getAsync('SELECT * FROM site_settings LIMIT 1');
        res.render('admin/settings', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            currentSettings: settings
        });
    } catch (error) {
        console.error('Error loading settings:', error);
        res.status(500).render('error', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            message: 'Error loading settings',
            error: error.message
        });
    }
});

// Admin bookings route
router.get('/bookings', isAdmin, async (req, res) => {
    try {
        const bookings = await allAsync(`
            SELECT b.*, e.title as event_title, e.event_date
            FROM bookings b
            JOIN events e ON b.event_id = e.id
            ORDER BY b.created_at DESC
        `);

        res.render('admin/bookings', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            bookings
        });
    } catch (error) {
        console.error('Error loading bookings:', error);
        res.status(500).render('error', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            message: 'Error loading bookings',
            error: error.message
        });
    }
});

// Update site settings
router.post('/settings', isAdmin, async (req, res) => {
    try {
        // Get data from either JSON body or form data
        let { siteName, siteDescription, primaryColor, secondaryColor } = req.body;

        // Fetch current settings for fallback
        const currentSettings = await getAsync('SELECT * FROM site_settings LIMIT 1');

        // Fallback to current value if missing
        if (!primaryColor) primaryColor = currentSettings.primary_color || '#f97316';
        if (!secondaryColor) secondaryColor = currentSettings.secondary_color || '#9333ea';

        // Validate input
        if (!siteName || !siteDescription) {
            const response = {
                success: false,
                message: 'Site name and description are required'
            };
            
            // Return JSON for AJAX requests, render error for form submissions
            if (req.xhr || req.headers.accept.includes('application/json')) {
                return res.status(400).json(response);
            }
            return res.status(400).render('admin/settings', {
                user: req.session.user,
                theme: req.query.theme || 'light',
                siteSettings: res.locals.siteSettings,
                error: response.message
            });
        }

        // Update settings
        await runAsync(
            `UPDATE site_settings 
            SET site_name = ?, 
                site_description = ?, 
                primary_color = ?,
                secondary_color = ?,
                updated_at = CURRENT_TIMESTAMP 
            WHERE id = 1`,
            [siteName, siteDescription, primaryColor, secondaryColor]
        );

        // Clear any cached settings by updating the timestamp
        const timestamp = Date.now();

        const response = {
            success: true,
            message: 'Settings updated successfully',
            timestamp: timestamp
        };

        // Return JSON for AJAX requests, redirect for form submissions
        if (req.xhr || req.headers.accept.includes('application/json')) {
            return res.json(response);
        }
        return res.redirect('/admin');
    } catch (error) {
        console.error('Error updating settings:', error);
        const response = {
            success: false,
            message: 'Error updating settings: ' + error.message
        };

        // Return JSON for AJAX requests, render error for form submissions
        if (req.xhr || req.headers.accept.includes('application/json')) {
            return res.status(500).json(response);
        }
        return res.status(500).render('admin/settings', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            error: response.message
        });
    }
});

// Admin edit event route
router.get('/events/:id', isAdmin, async (req, res) => {
    try {
        // Get event with current status
        const event = await getAsync('SELECT * FROM events WHERE id = ?', [req.params.id]);
        
        if (!event) {
            return res.status(404).render('error', {
                user: req.session.user,
                theme: req.query.theme || 'light',
                siteSettings: res.locals.siteSettings,
                message: 'Event not found',
                error: 'The requested event could not be found'
            });
        }

        res.render('admin/edit-event', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            event
        });
    } catch (error) {
        console.error('Error fetching event:', error);
        res.status(500).render('error', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            message: 'Error loading event',
            error: error.message
        });
    }
});

// Admin create event route
router.get('/events/new', isAdmin, async (req, res) => {
    try {
        res.render('admin/edit-event', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            event: null
        });
    } catch (error) {
        console.error('Error loading create event page:', error);
        res.status(500).render('error', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            message: 'Error loading create event page',
            error: error.message
        });
    }
});

// Create new event
router.post('/events', isAdmin, async (req, res) => {
    try {
        const { 
            id,
            title, 
            description, 
            event_date,
            location,
            venue,
            full_price_tickets,
            full_price,
            concession_tickets,
            concession_price,
            status
        } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: 'Title and description are required'
            });
        }

        // Convert and validate numeric fields
        const numericFields = {
            full_price_tickets: parseInt(full_price_tickets) || 0,
            full_price: parseFloat(full_price) || 0,
            concession_tickets: parseInt(concession_tickets) || 0,
            concession_price: parseFloat(concession_price) || 0
        };

        if (id) {
            // Update existing event
            await runAsync(
                `UPDATE events 
                SET title = ?, 
                    description = ?, 
                    event_date = ?,
                    location = ?,
                    venue = ?,
                    full_price_tickets = ?,
                    full_price = ?,
                    concession_tickets = ?,
                    concession_price = ?,
                    status = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?`,
                [
                    title, 
                    description, 
                    event_date,
                    location,
                    venue,
                    numericFields.full_price_tickets,
                    numericFields.full_price,
                    numericFields.concession_tickets,
                    numericFields.concession_price,
                    status,
                    id
                ]
            );
        } else {
            // Create new event
            await runAsync(
                `INSERT INTO events (
                    title, 
                    description, 
                    event_date,
                    location,
                    venue,
                    full_price_tickets,
                    full_price,
                    concession_tickets,
                    concession_price,
                    status,
                    organiser_id,
                    published_at,
                    created_at,
                    updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
                [
                    title, 
                    description, 
                    event_date,
                    location,
                    venue,
                    numericFields.full_price_tickets,
                    numericFields.full_price,
                    numericFields.concession_tickets,
                    numericFields.concession_price,
                    status || 'draft',
                    req.session.user.id,
                    status === 'published' ? new Date().toISOString() : null
                ]
            );
        }

        res.json({
            success: true,
            message: id ? 'Event updated successfully' : 'Event created successfully'
        });
    } catch (error) {
        console.error('Error saving event:', error);
        res.status(500).json({
            success: false,
            message: 'Error saving event: ' + error.message
        });
    }
});

// Update existing event (PUT route)
router.put('/events/:id', isAdmin, async (req, res) => {
    try {
        const { 
            title, 
            description, 
            event_date,
            location,
            venue,
            full_price_tickets,
            full_price,
            concession_tickets,
            concession_price,
            status
        } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: 'Title and description are required'
            });
        }

        // Convert and validate numeric fields
        const numericFields = {
            full_price_tickets: parseInt(full_price_tickets) || 0,
            full_price: parseFloat(full_price) || 0,
            concession_tickets: parseInt(concession_tickets) || 0,
            concession_price: parseFloat(concession_price) || 0
        };

        // Check if event exists
        const existingEvent = await getAsync('SELECT * FROM events WHERE id = ?', [req.params.id]);
        if (!existingEvent) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Update existing event
        await runAsync(
            `UPDATE events 
            SET title = ?, 
                description = ?, 
                event_date = ?,
                location = ?,
                venue = ?,
                full_price_tickets = ?,
                full_price = ?,
                concession_tickets = ?,
                concession_price = ?,
                status = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
            [
                title, 
                description, 
                event_date,
                location,
                venue,
                numericFields.full_price_tickets,
                numericFields.full_price,
                numericFields.concession_tickets,
                numericFields.concession_price,
                status,
                req.params.id
            ]
        );

        res.json({
            success: true,
            message: 'Event updated successfully'
        });
    } catch (error) {
        console.error('Error updating event:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating event: ' + error.message
        });
    }
});

// Publish event route
router.post('/events/:id/publish', isAdmin, async (req, res) => {
    try {
        // First check if the event exists
        const event = await getAsync('SELECT * FROM events WHERE id = ?', [req.params.id]);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Update event status to published and set published_at timestamp
        await runAsync(
            `UPDATE events 
            SET status = 'published', 
                published_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP 
            WHERE id = ?`,
            [req.params.id]
        );

        // Verify the update
        const updatedEvent = await getAsync('SELECT * FROM events WHERE id = ?', [req.params.id]);
        if (!updatedEvent || updatedEvent.status !== 'published') {
            throw new Error('Failed to publish event');
        }

        res.json({
            success: true,
            message: 'Event published successfully',
            event: updatedEvent
        });
    } catch (error) {
        console.error('Error publishing event:', error);
        res.status(500).json({
            success: false,
            message: 'Error publishing event: ' + error.message
        });
    }
});

// Move to draft route
router.post('/events/:id/draft', isAdmin, async (req, res) => {
    try {
        // First check if the event exists
        const event = await getAsync('SELECT * FROM events WHERE id = ?', [req.params.id]);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Update event status to draft
        await runAsync(
            `UPDATE events 
            SET status = 'draft',
                updated_at = CURRENT_TIMESTAMP 
            WHERE id = ?`,
            [req.params.id]
        );

        // Verify the update
        const updatedEvent = await getAsync('SELECT * FROM events WHERE id = ?', [req.params.id]);
        if (!updatedEvent || updatedEvent.status !== 'draft') {
            throw new Error('Failed to move event to draft');
        }

        res.json({
            success: true,
            message: 'Event moved to draft successfully',
            event: updatedEvent
        });
    } catch (error) {
        console.error('Error moving event to draft:', error);
        res.status(500).json({
            success: false,
            message: 'Error moving event to draft: ' + error.message
        });
    }
});

// Delete event
router.delete('/events/:id', isAdmin, async (req, res) => {
    try {
        // First check if the event exists
        const event = await getAsync('SELECT * FROM events WHERE id = ?', [req.params.id]);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Check if there are any bookings for this event
        const bookings = await allAsync('SELECT * FROM bookings WHERE event_id = ?', [req.params.id]);
        if (bookings && bookings.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete event: There are existing bookings for this event. Please cancel all bookings first.'
            });
        }

        // Delete the event from the database
        await runAsync('DELETE FROM events WHERE id = ?', [req.params.id]);

        // Verify the deletion
        const deletedEvent = await getAsync('SELECT * FROM events WHERE id = ?', [req.params.id]);
        if (deletedEvent) {
            throw new Error('Failed to delete event');
        }

        res.json({
            success: true,
            message: 'Event deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting event:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting event: ' + error.message
        });
    }
});

// Public API endpoint for site settings
router.get('/api/settings', isAdmin, async (req, res) => {
    try {
        const settings = await getAsync('SELECT * FROM site_settings LIMIT 1');
        if (!settings) {
            return res.status(404).json({ error: 'Site settings not found' });
        }
        res.json(settings);
    } catch (error) {
        console.error('Error fetching site settings:', error);
        res.status(500).json({ error: 'Error fetching site settings' });
    }
});

// Admin events route
router.get('/events', isAdmin, async (req, res) => {
    try {
        // Get all events with booking counts and revenue
        const events = await allAsync(`
            SELECT e.*, 
                   COUNT(b.id) as booking_count,
                   SUM(b.total_price) as total_revenue
            FROM events e
            LEFT JOIN bookings b ON e.id = b.event_id
            GROUP BY e.id
            ORDER BY e.event_date DESC
        `);

        // Separate published and draft events
        const publishedEvents = events.filter(event => event.status === 'published').map(event => ({
            ...event,
            published_at: event.published_at || event.created_at
        }));
        const draftEvents = events.filter(event => event.status === 'draft');

        // Get booking counts for each event
        const eventBookings = {};
        for (const event of events) {
            eventBookings[event.id] = event.booking_count || 0;
        }

        res.render('admin/events', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            publishedEvents,
            draftEvents,
            eventBookings
        });
    } catch (error) {
        console.error('Error loading events:', error);
        res.status(500).render('error', {
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            message: 'Error loading events',
            error: error.message
        });
    }
});

module.exports = router; 