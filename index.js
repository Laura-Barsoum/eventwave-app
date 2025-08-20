/**
* index.js
*/

// Set up express, bodyparser and EJS
const express = require('express');
const path = require('path');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const app = express();
const port = 3000;
var bodyParser = require("body-parser");
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.set('view engine', 'ejs'); // set the app to use ejs for rendering
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/css', express.static(path.join(__dirname, 'public/css')));
app.use('/assets', express.static(path.join(__dirname, 'public/dist/assets')));
app.use('/attendee', express.static(path.join(__dirname, 'public/dist')));

// Set up session middleware
app.use(session({
    store: new SQLiteStore({
        db: 'sessions.db',
        dir: './'
    }),
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        sameSite: 'lax',
        domain: 'localhost'
    }
}));

// Set up SQLite
// Use the centralized database connection from db.js
const { db, runAsync, getAsync, allAsync } = require('./db');
global.db = db; // Keep global.db for backward compatibility with existing code

// Middleware to fetch site settings
const fetchSiteSettings = async (req, res, next) => {
    try {
        const settings = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM site_settings LIMIT 1', (err, row) => {
                if (err) reject(err);
                else resolve(row || { 
                    site_name: 'EventWave', 
                    site_description: 'Your Event Management Platform',
                    primary_color: '#f97316',
                    secondary_color: '#9333ea'
                });
            });
        });
        // Transform snake_case to camelCase for the frontend
        res.locals.siteSettings = {
            siteName: settings.site_name,
            siteDescription: settings.site_description,
            primaryColor: settings.primary_color,
            secondaryColor: settings.secondary_color
        };
        next();
    } catch (error) {
        console.error('Error fetching site settings:', error);
        res.locals.siteSettings = { 
            siteName: 'EventWave', 
            siteDescription: 'Your Event Management Platform',
            primaryColor: '#f97316',
            secondaryColor: '#9333ea'
        };
        next();
    }
};

// Apply the middleware to all routes
app.use(fetchSiteSettings);

// Authentication middleware
const isAuthenticated = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/auth/signin?portal=user&redirect=' + encodeURIComponent(req.originalUrl));
    }
    next();
};

// Mount routes
app.use('/', require('./routes/home'));
app.use('/auth', require('./routes/auth'));
app.use('/admin', require('./routes/admin'));
app.use('/api', require('./routes/api'));

// Admin route - must be after auth routes
app.get('/admin', (req, res, next) => {
    if (!req.session.user || req.session.user.role !== 'admin') {
        return res.redirect('/auth/signin?portal=admin&redirect=/admin');
    }
    next();
});

// Server-side routes for EJS views
app.get('/events', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/auth/signin?portal=user&redirect=' + encodeURIComponent(req.originalUrl));
    }

    // Query to get all published events
    const query = `
        SELECT * FROM events 
        WHERE status = 'published'
        ORDER BY event_date ASC
    `;

    console.log('Fetching events with query:', query);

    db.all(query, [], (err, events) => {
        if (err) {
            console.error('Error fetching events:', err);
            events = [];
        }

        // Log the events being sent to the view
        console.log('Events being sent to view:', events);
        if (events.length === 0) {
            console.log('No events found! Checking database...');
            checkEvents();
        }

        res.render('events', { 
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            events: events || [],
            path: '/events'
        });
    });
});

app.get('/events/:id', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/auth/signin?portal=user&redirect=' + encodeURIComponent(req.originalUrl));
    }

    const eventId = req.params.id;

    // Query to get the specific event
    const query = `
        SELECT * FROM events 
        WHERE id = ? 
        AND status = 'published'
    `;

    console.log('Fetching event with ID:', eventId);

    db.get(query, [eventId], (err, event) => {
        if (err) {
            console.error('Error fetching event:', err);
            return res.redirect('/events?error=Failed to load event details');
        }

        if (!event) {
            console.log('Event not found:', eventId);
            return res.redirect('/events?error=Event not found');
        }

        console.log('Found event:', event);

        res.render('event-details', { 
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            event: event,
            path: '/events'
        });
    });
});

// Initialize Gemini API
const { GoogleGenerativeAI } = require('@google/generative-ai');
const genAI = new GoogleGenerativeAI("AIzaSyCsj9SHBVL4SqqZ-BTUnnDccU-lkNfGHWw");

// Function to generate recommendations using Gemini
async function generateGeminiRecommendations(bookingHistory, availableEvents) {
    try {
        // If no booking history, return first 3 available events
        if (bookingHistory.length === 0) {
            console.log('No booking history, returning first 3 available events');
            return availableEvents.slice(0, 3);
        }

        // Initialize Gemini model
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });

        // Prepare booking history data for Gemini
        const bookingHistoryText = bookingHistory.map(booking => ({
            title: booking.title,
            description: booking.description,
            date: new Date(booking.event_date).toLocaleDateString(),
            location: booking.location,
            venue: booking.venue
        }));

        // Prepare available events data for Gemini
        const availableEventsText = availableEvents.map(event => ({
            id: event.id,
            title: event.title,
            description: event.description,
            date: new Date(event.event_date).toLocaleDateString(),
            location: event.location,
            venue: event.venue,
            full_price: event.full_price,
            concession_price: event.concession_price
        }));

        // Create prompt for Gemini
        const prompt = `Based on the user's booking history:
${JSON.stringify(bookingHistoryText, null, 2)}

And these available events:
${JSON.stringify(availableEventsText, null, 2)}

Please analyze the user's preferences and recommend the top 3 events they would most likely enjoy. Consider:
1. Similar event types and themes
2. Location preferences
3. Price range preferences
4. Timing preferences
5. Venue preferences

Return only the event IDs in order of relevance, separated by commas.`;

        // Generate content with error handling
        try {
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            console.log('Gemini response:', text);

            // Parse the response to get event IDs
            const recommendedIds = text
                .split(',')
                .map(id => parseInt(id.trim()))
                .filter(id => !isNaN(id));

            console.log('Parsed recommended IDs:', recommendedIds);

            // Map recommended IDs back to full event objects
            let recommendedEvents = recommendedIds
                .map(id => availableEvents.find(event => event.id === id))
                .filter(event => event !== undefined);

            console.log('Initial recommended events:', recommendedEvents.length);

            // If Gemini didn't return enough recommendations, fill with remaining events (max 3 total)
            if (recommendedEvents.length < 3) {
                const remainingEvents = availableEvents
                    .filter(event => !recommendedEvents.some(rec => rec.id === event.id))
                    .slice(0, 3 - recommendedEvents.length);
                recommendedEvents = recommendedEvents.concat(remainingEvents);
                console.log('Added remaining events, total now:', recommendedEvents.length);
            }

            // Return only top 3 recommendations
            return recommendedEvents.slice(0, 3);
        } catch (geminiError) {
            console.error('Error with Gemini API:', geminiError);
            // Fallback to basic recommendations if Gemini fails
            console.log('Gemini failed, returning first 3 available events');
            return availableEvents.slice(0, 3);
        }
    } catch (error) {
        console.error('Error generating recommendations:', error);
        // Fallback to basic recommendations if anything fails
        console.log('General error, returning first 3 available events');
        return availableEvents.slice(0, 3);
    }
}

app.get('/recommendations', async (req, res) => {
    if (!req.session.user) {
        return res.redirect('/auth/signin?portal=user&redirect=' + encodeURIComponent(req.originalUrl));
    }

    try {
        console.log('Fetching recommendations for user:', req.session.user.id);

        // Get user's booking history
        const bookingHistory = await new Promise((resolve, reject) => {
            db.all(`
                SELECT e.* 
                FROM events e
                JOIN bookings b ON e.id = b.event_id
                WHERE b.user_id = ?
                ORDER BY b.created_at DESC
            `, [req.session.user.id], (err, rows) => {
                if (err) {
                    console.error('Error fetching booking history:', err);
                    reject(err);
                } else {
                    console.log('Found booking history:', rows);
                    resolve(rows);
                }
            });
        });

        // Get available events (not booked by user)
        const availableEvents = await new Promise((resolve, reject) => {
            db.all(`
                SELECT e.* 
                FROM events e
                WHERE e.id NOT IN (
                    SELECT event_id 
                    FROM bookings 
                    WHERE user_id = ?
                )
                AND e.event_date > datetime('now')
                AND e.status = 'published'
                ORDER BY e.event_date ASC
            `, [req.session.user.id], (err, rows) => {
                if (err) {
                    console.error('Error fetching available events:', err);
                    reject(err);
                } else {
                    console.log('Found available events:', rows);
                    resolve(rows);
                }
            });
        });

        // If no available events, return empty array
        if (!availableEvents || availableEvents.length === 0) {
            console.log('No available events found');
            return res.render('recommendations', { 
                user: req.session.user,
                theme: req.query.theme || 'light',
                siteSettings: res.locals.siteSettings,
                recommendations: [],
                hasBookingHistory: bookingHistory.length > 0,
                path: '/recommendations'
            });
        }

        // Generate recommendations using Gemini
        console.log('Generating recommendations with Gemini...');
        const recommendations = await generateGeminiRecommendations(bookingHistory, availableEvents);
        console.log('Generated recommendations:', recommendations);

        res.render('recommendations', { 
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            recommendations: recommendations || [],
            hasBookingHistory: bookingHistory.length > 0,
            path: '/recommendations'
        });
    } catch (error) {
        console.error('Error in recommendations route:', error);
        res.render('recommendations', { 
            user: req.session.user,
            theme: req.query.theme || 'light',
            siteSettings: res.locals.siteSettings,
            recommendations: [],
            hasBookingHistory: false,
            path: '/recommendations'
        });
    }
});

// User bookings route
app.get('/user-bookings', isAuthenticated, async (req, res) => {
  try {
    console.log('Fetching bookings for user:', req.session.user.id); // Debug log

    // Get user's bookings with event details and ticket type
    const rawBookings = await new Promise((resolve, reject) => {
      db.all(
        `SELECT b.*, e.title as event_title, e.event_date, e.location, e.venue, t.name as ticket_type_name
         FROM bookings b
         JOIN events e ON b.event_id = e.id
         JOIN ticket_types t ON b.ticket_type_id = t.id
         WHERE b.user_id = ?
         ORDER BY b.created_at DESC`,
        [req.session.user.id],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    // Aggregate bookings by event
    const bookingsMap = {};
    rawBookings.forEach(b => {
      const key = b.event_id;
      if (!bookingsMap[key]) {
        bookingsMap[key] = {
          event_title: b.event_title,
          event_date: b.event_date,
          location: b.location,
          venue: b.venue,
          full_price_tickets: 0,
          concession_tickets: 0,
          total_price: 0,
          booking_date: b.created_at,
          status: b.status || 'confirmed',
        };
      }
      if (b.ticket_type_name === 'Full Price Ticket') {
        bookingsMap[key].full_price_tickets += b.quantity;
      } else if (b.ticket_type_name === 'Concession Ticket') {
        bookingsMap[key].concession_tickets += b.quantity;
      }
      bookingsMap[key].total_price += Number(b.total_price) || 0;
      // Use the latest booking date if there are multiple
      if (b.created_at > bookingsMap[key].booking_date) {
        bookingsMap[key].booking_date = b.created_at;
      }
    });
    const bookings = Object.values(bookingsMap);

    res.render('user-bookings', {
      user: req.session.user,
      theme: req.query.theme || 'light',
      siteSettings: res.locals.siteSettings,
      bookings: bookings || [],
      recommendedEvents: [], // removed recommendations
      path: '/user-bookings'
    });

  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.redirect('/events?error=Failed to load bookings');
  }
});

// Booking route
app.post('/bookings', isAuthenticated, async (req, res) => {
  const { eventId, fullName, fullPriceTickets, concessionTickets } = req.body;
  
  try {
    console.log('Received booking POST:', req.body);
    console.log('Processing booking for user:', req.session.user.id);
    console.log('Booking details:', { eventId, fullName, fullPriceTickets, concessionTickets });

    // Input validation
    if (!eventId || !fullName || !fullPriceTickets || !concessionTickets) {
      return res.redirect('/events?error=Please fill in all required fields');
    }

    const fullPriceCount = parseInt(fullPriceTickets) || 0;
    const concessionCount = parseInt(concessionTickets) || 0;

    if (fullPriceCount < 0 || concessionCount < 0) {
      return res.redirect('/events?error=Invalid ticket quantities');
    }

    if (fullPriceCount === 0 && concessionCount === 0) {
      return res.redirect('/events?error=Please select at least one ticket');
    }

    // Get event details
    const event = await getAsync(
      'SELECT * FROM events WHERE id = ? AND status = "published"',
      [eventId]
    );

    if (!event) {
      return res.redirect('/events?error=Event not found or not available');
    }

    // Check ticket availability
    if (fullPriceCount > event.full_price_tickets ||
        concessionCount > event.concession_tickets) {
      return res.redirect('/events?error=Not enough tickets available');
    }

    // Calculate total price (always sum both types)
    console.log('Raw event object:', event);
    const fullPrice = parseFloat(event.full_price || event.fullPrice) || 0;
    const concessionPrice = parseFloat(event.concession_price || event.concessionPrice) || 0;
    console.log('event.full_price:', event.full_price, 'event.concession_price:', event.concession_price);
    console.log('event.fullPrice:', event.fullPrice, 'event.concessionPrice:', event.concessionPrice);
    console.log('fullPrice:', fullPrice, 'concessionPrice:', concessionPrice);
    console.log('fullPriceCount:', fullPriceCount, 'concessionCount:', concessionCount);
    const totalPrice = (fullPriceCount * fullPrice) + (concessionCount * concessionPrice);
    console.log('totalPrice:', totalPrice);

    console.log('Creating booking with details:', {
      userId: req.session.user.id,
      eventId,
      fullName,
      fullPriceCount,
      concessionCount,
      totalPrice
    });

    // Get ticket type IDs
    const ticketTypes = await new Promise((resolve, reject) => {
      db.all(
        'SELECT id, name FROM ticket_types WHERE event_id = ?',
        [eventId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    const fullPriceTicketType = ticketTypes.find(t => t.name === 'Full Price Ticket');
    const concessionTicketType = ticketTypes.find(t => t.name === 'Concession Ticket');

    if (!fullPriceTicketType || !concessionTicketType) {
      return res.redirect('/events?error=Invalid ticket types');
    }

    // Create booking
    const booking = await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO bookings (
          user_id, event_id, ticket_type_id, quantity, total_price, created_at
        ) VALUES (?, ?, ?, ?, ?, datetime('now'))`,
        [
          req.session.user.id,
          eventId,
          fullPriceCount > 0 ? fullPriceTicketType.id : concessionTicketType.id,
          fullPriceCount > 0 ? fullPriceCount : concessionCount,
          totalPrice
        ],
        function(err) {
          if (err) reject(err);
          else resolve(this);
        }
      );
    });

    console.log('Booking created with ID:', booking.lastID);

    // Update ticket availability in events table
    await new Promise((resolve, reject) => {
      db.run(
        `UPDATE events 
        SET full_price_tickets = full_price_tickets - ?,
            concession_tickets = concession_tickets - ?
        WHERE id = ?`,
        [fullPriceCount, concessionCount, eventId],
        function(err) {
          if (err) reject(err);
          else resolve(this);
        }
      );
    });

    // Update ticket availability in ticket_types table
    if (fullPriceCount > 0) {
      await new Promise((resolve, reject) => {
        db.run(
          `UPDATE ticket_types 
          SET quantity = quantity - ?
          WHERE id = ?`,
          [fullPriceCount, fullPriceTicketType.id],
          function(err) {
            if (err) reject(err);
            else resolve(this);
          }
        );
      });
    }

    if (concessionCount > 0) {
      await new Promise((resolve, reject) => {
        db.run(
          `UPDATE ticket_types 
          SET quantity = quantity - ?
          WHERE id = ?`,
          [concessionCount, concessionTicketType.id],
          function(err) {
            if (err) reject(err);
            else resolve(this);
          }
        );
      });
    }

    // Get the booking details for the success page
    const bookingDetails = {
      id: booking.lastID,
      eventTitle: event.title || event.eventTitle || event.name || '',
      eventDate: event.event_date || event.eventDate || event.date || '',
      fullPriceTickets: fullPriceCount,
      concessionTickets: concessionCount,
      totalPrice: totalPrice,
      fullName: fullName,
      status: 'confirmed'
    };

    console.log('bookingDetails for success page:', bookingDetails);

    // Render success page
    res.render('booking-success', {
      user: req.session.user,
      theme: req.query.theme || 'light',
      siteSettings: res.locals.siteSettings,
      booking: bookingDetails
    });

  } catch (error) {
    console.error('Booking error:', error);
    res.redirect('/events?error=Failed to process booking');
  }
});

// Attendee React app route - must be after all other specific routes
app.get('/attendee', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/auth/signin?portal=user&redirect=/attendee');
    }
    if (req.session.user.role !== 'user') {
        return res.redirect('/?error=Access denied. Please sign in as an attendee.');
    }
    res.sendFile(path.join(__dirname, 'public/dist/index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).render('error', {
        user: req.session.user,
        theme: req.query.theme || 'light',
        siteSettings: res.locals.siteSettings,
        message: err.message || 'Something went wrong',
        error: err.stack
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).render('error', {
        user: req.session.user,
        theme: req.query.theme || 'light',
        siteSettings: res.locals.siteSettings,
        message: 'Page not found',
        error: 'The requested page could not be found'
    });
});

// Catch-all route for React app assets
app.get('/*', (req, res, next) => {
    // Check if the request is for a static asset
    if (req.path.startsWith('/assets/') || req.path.endsWith('.js') || req.path.endsWith('.css')) {
        return res.sendFile(path.join(__dirname, 'public/dist', req.path));
    }
    
    // Check if the request is for the attendee React app
    if (req.path === '/attendee') {
        return res.sendFile(path.join(__dirname, 'public/dist/index.html'));
    }
    
    // For all other routes, pass to next middleware
    next();
});

// Function to check current events
function checkEvents() {
    const query = `
        SELECT id, title, status, event_date, published_at 
        FROM events 
        ORDER BY event_date ASC
    `;

    db.all(query, [], (err, events) => {
        if (err) {
            console.error('Error checking events:', err);
        } else {
            console.log('Current events in database:', events);
            if (events.length === 0) {
                console.log('No events found in database!');
            } else {
                console.log(`Found ${events.length} events`);
                events.forEach(event => {
                    console.log(`- ${event.title} (${event.status}) on ${event.event_date}`);
                });
            }
        }
    });
}

// Make the web application listen for HTTP requests
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
    console.log(`Frontend development server running on http://localhost:5173`);
});