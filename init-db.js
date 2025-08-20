#!/usr/bin/env node

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcrypt');
const { db, runAsync } = require('./db');

// Read main schema file
const schema = fs.readFileSync(path.join(__dirname, 'db_schema.sql'), 'utf8');

// Initialize database
async function initDatabase() {
    try {
        // Run schema
        await new Promise((resolve, reject) => {
            db.exec(schema, (err) => {
                if (err) reject(err);
                else resolve();
            });
        });

        // Hash admin password
        const hashedPassword = await bcrypt.hash('admin123', 10);

        // Update admin password
        await runAsync(
            'UPDATE users SET password = ? WHERE email = ?',
            [hashedPassword, 'admin@eventwave.com']
        );

        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Error initializing database:', error);
        process.exit(1);
    }
}

initDatabase(); 