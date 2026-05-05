const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'ecommerce.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        
        // Create Products Table
        db.run(`CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            price REAL NOT NULL,
            image TEXT
        )`, (err) => {
            if (!err) {
                // Seed dummy data if empty
                db.get("SELECT COUNT(*) AS count FROM products", (err, row) => {
                    if (row.count === 0) {
                        const insert = 'INSERT INTO products (name, description, price, image) VALUES (?, ?, ?, ?)';
                        db.run(insert, ['Mechanical Keyboard', 'RGB Mechanical Keyboard with Blue Switches', 450000, 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=500&q=80']);
                        db.run(insert, ['Gaming Setup', 'Enhanced Gaming Setup Monitor + Gaming Mouse + Mechanical Keyboard', 3500000, 'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=500&q=80']);
                        db.run(insert, ['24" Monitor', '144Hz IPS Gaming Monitor', 2100000, 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=500&q=80']);
                        console.log('Dummy products inserted.');
                    } else {
                        // Update existing placeholder images to unsplash
                        db.run(`UPDATE products SET image = 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=500&q=80' WHERE name LIKE '%Keyboard%'`);
                        db.run(`UPDATE products SET image = 'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=500&q=80' WHERE name LIKE '%Setup%'`);
                        db.run(`UPDATE products SET image = 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=500&q=80' WHERE name LIKE '%Monitor%'`);
                    }
                });
            }
        });

        // Create Orders Table
        db.run(`CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            total_price REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'Pending',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        
        // Create Order Items Table
        db.run(`CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER,
            product_id INTEGER,
            quantity INTEGER,
            price REAL,
            FOREIGN KEY(order_id) REFERENCES orders(id),
            FOREIGN KEY(product_id) REFERENCES products(id)
        )`);
    }
});

module.exports = db;
