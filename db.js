const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create a single database connection that will be shared
const db = new sqlite3.Database(path.join(__dirname, 'database.db'), sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
    if (err) {
        console.error('Error connecting to database:', err);
        process.exit(1); // Exit if we can't connect to the database
    } else {
        console.log('Connected to SQLite database');
        // Enable WAL mode for better concurrency
        db.run('PRAGMA journal_mode = WAL', (err) => {
            if (err) console.error('Error setting WAL mode:', err);
        });
        // Set busy timeout to handle concurrent access
        db.run('PRAGMA busy_timeout = 5000', (err) => {
            if (err) console.error('Error setting busy timeout:', err);
        });
        // Enable foreign keys
        db.run('PRAGMA foreign_keys = ON', (err) => {
            if (err) console.error('Error enabling foreign keys:', err);
        });
    }
});

// Promisify database operations with better error handling
function runAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function(err) {
            if (err) {
                console.error('Database error:', err);
                console.error('SQL:', sql);
                console.error('Params:', params);
                reject(err);
            } else {
                resolve(this);
            }
        });
    });
}

function getAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) {
                console.error('Database error:', err);
                console.error('SQL:', sql);
                console.error('Params:', params);
                reject(err);
            } else {
                resolve(row);
            }
        });
    });
}

function allAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) {
                console.error('Database error:', err);
                console.error('SQL:', sql);
                console.error('Params:', params);
                reject(err);
            } else {
                resolve(rows);
            }
        });
    });
}

// Handle process termination
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err);
        } else {
            console.log('Database connection closed');
        }
        process.exit(0);
    });
});

// Handle uncaught errors
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    db.close((closeErr) => {
        if (closeErr) {
            console.error('Error closing database:', closeErr);
        }
        process.exit(1);
    });
});

module.exports = {
    db,
    runAsync,
    getAsync,
    allAsync
}; 