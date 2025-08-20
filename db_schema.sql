-- This makes sure that foreign_key constraints are observed and that errors will be thrown for violations
PRAGMA foreign_keys=ON;

BEGIN TRANSACTION;

-- Create site_settings table
CREATE TABLE IF NOT EXISTS site_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    site_name TEXT NOT NULL DEFAULT 'EventWave',
    site_description TEXT NOT NULL DEFAULT 'Your Event Management Platform',
    primary_color TEXT NOT NULL DEFAULT '#f97316',
    secondary_color TEXT NOT NULL DEFAULT '#9333ea',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default site settings
INSERT OR IGNORE INTO site_settings (site_name, site_description, primary_color, secondary_color) 
VALUES ('EventWave', 'Your Event Management Platform', '#f97316', '#9333ea');

-- Create users table with all necessary columns
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    reset_code TEXT,
    reset_code_expiry TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert admin user and your user
INSERT OR IGNORE INTO users (name, email, password, role) VALUES 
('Admin User', 'admin@eventwave.com', 'admin123', 'admin'),
('la', 'la4@yahoo.com', 'la123', 'user');

-- Create events table (merged definition)
CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    event_date TEXT NOT NULL,
    location TEXT NOT NULL,
    venue TEXT NOT NULL,
    full_price_tickets INTEGER NOT NULL DEFAULT 0,
    full_price REAL NOT NULL DEFAULT 0,
    concession_tickets INTEGER NOT NULL DEFAULT 0,
    concession_price REAL NOT NULL DEFAULT 0,
    status TEXT DEFAULT 'draft',
    organiser_id INTEGER NOT NULL,
    published_at TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organiser_id) REFERENCES users(id)
);

-- Create ticket_types table
CREATE TABLE IF NOT EXISTS ticket_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    quantity INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(id)
);

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
);

-- Create bookings table
CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    event_id INTEGER NOT NULL,
    ticket_type_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (event_id) REFERENCES events(id),
    FOREIGN KEY (ticket_type_id) REFERENCES ticket_types(id)
);

-- Create user_bookings table
CREATE TABLE IF NOT EXISTS user_bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    event_id INTEGER NOT NULL,
    full_price_tickets INTEGER NOT NULL DEFAULT 0,
    concession_tickets INTEGER NOT NULL DEFAULT 0,
    total_price DECIMAL(10,2) NOT NULL,
    booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (event_id) REFERENCES events(id)
);

-- Insert default categories (merged, no duplicates)
INSERT OR IGNORE INTO categories (name) VALUES ('Music');
INSERT OR IGNORE INTO categories (name) VALUES ('Sports');
INSERT OR IGNORE INTO categories (name) VALUES ('Tech');
INSERT OR IGNORE INTO categories (name) VALUES ('Art');
INSERT OR IGNORE INTO categories (name) VALUES ('Food & Drinks');

-- Insert sample events (merged, no duplicates)
INSERT OR IGNORE INTO events (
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
    published_at
) VALUES
('Summer Music Festival', 'A three-day music festival featuring top artists from around the world.', '2024-07-15', 'Central Park', 'Main Stage', 100, 199.99, 50, 149.99, 'published', 1, CURRENT_TIMESTAMP),
('Tech Conference 2024', 'Annual technology conference with workshops and networking opportunities.', '2024-06-20', 'Convention Center', 'Grand Hall', 200, 299.99, 100, 249.99, 'published', 1, CURRENT_TIMESTAMP),
('Art Exhibition', 'Contemporary art exhibition showcasing local and international artists.', '2024-08-05', 'Modern Art Museum', 'Main Gallery', 50, 49.99, 25, 39.99, 'published', 1, CURRENT_TIMESTAMP),
('Food & Wine Festival', 'Taste the best local cuisine and wines from renowned chefs.', '2024-09-10', 'City Square', 'Wine Pavilion', 150, 79.99, 75, 59.99, 'published', 1, CURRENT_TIMESTAMP);

-- Insert sample ticket types
INSERT OR IGNORE INTO ticket_types (event_id, name, price, quantity) VALUES
(1, 'Full Price Ticket', 199.99, 100),
(1, 'Concession Ticket', 149.99, 50),
(2, 'Full Price Ticket', 299.99, 200),
(2, 'Concession Ticket', 249.99, 100),
(3, 'Full Price Ticket', 49.99, 50),
(3, 'Concession Ticket', 39.99, 25),
(4, 'Full Price Ticket', 79.99, 150),
(4, 'Concession Ticket', 59.99, 75);

COMMIT;

