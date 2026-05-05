const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Setup Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Setup Session
app.use(session({
    secret: 'secret-key-ecommerce',
    resave: false,
    saveUninitialized: true
}));

// Initialize cart in session if not exists
app.use((req, res, next) => {
    if (!req.session.cart) {
        req.session.cart = [];
    }
    res.locals.cartCount = req.session.cart.reduce((total, item) => total + item.quantity, 0);
    next();
});

// Routes

// 1. Halaman Katalog (Home)
app.get('/', (req, res) => {
    db.all("SELECT * FROM products", [], (err, rows) => {
        if (err) {
            return res.status(500).send("Database error");
        }
        res.render('index', { products: rows });
    });
});

// 2. Tambah ke Keranjang
app.post('/cart/add/:id', (req, res) => {
    const productId = parseInt(req.params.id);
    db.get("SELECT * FROM products WHERE id = ?", [productId], (err, product) => {
        if (err || !product) {
            return res.status(404).send("Product not found");
        }
        
        const existingItem = req.session.cart.find(item => item.id === productId);
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            req.session.cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image,
                quantity: 1
            });
        }
        res.redirect('/');
    });
});

// 3. Halaman Keranjang
app.get('/cart', (req, res) => {
    const cart = req.session.cart;
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    res.render('cart', { cart, total });
});

// 4. Hapus item dari keranjang
app.post('/cart/remove/:id', (req, res) => {
    const productId = parseInt(req.params.id);
    req.session.cart = req.session.cart.filter(item => item.id !== productId);
    res.redirect('/cart');
});

// 5. Checkout
app.post('/checkout', (req, res) => {
    const cart = req.session.cart;
    if (cart.length === 0) {
        return res.redirect('/cart');
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    db.run("INSERT INTO orders (total_price, status) VALUES (?, ?)", [total, 'Pending'], function(err) {
        if (err) {
            return res.status(500).send("Checkout failed");
        }
        
        const orderId = this.lastID;
        const stmt = db.prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
        
        cart.forEach(item => {
            stmt.run(orderId, item.id, item.quantity, item.price);
        });
        stmt.finalize();
        
        // Clear cart
        req.session.cart = [];
        
        res.redirect(`/order/${orderId}`);
    });
});

// 6. Halaman Detail Pesanan (Payment/Cancel)
app.get('/order/:id', (req, res) => {
    const orderId = req.params.id;
    
    db.get("SELECT * FROM orders WHERE id = ?", [orderId], (err, order) => {
        if (err || !order) {
            return res.status(404).send("Order not found");
        }
        
        db.all(`
            SELECT oi.*, p.name 
            FROM order_items oi
            JOIN products p ON oi.product_id = p.id
            WHERE oi.order_id = ?
        `, [orderId], (err, items) => {
            if (err) {
                return res.status(500).send("Error fetching order items");
            }
            
            res.render('order', { order, items });
        });
    });
});

// 7. Update Status Pesanan (Bayar / Batal)
app.post('/order/:id/status', (req, res) => {
    const orderId = req.params.id;
    const { action } = req.body; // 'pay' or 'cancel'
    
    let status = 'Pending';
    if (action === 'pay') status = 'Paid';
    if (action === 'cancel') status = 'Cancelled';
    
    db.run("UPDATE orders SET status = ? WHERE id = ?", [status, orderId], (err) => {
        if (err) {
            return res.status(500).send("Update failed");
        }
        res.redirect(`/order/${orderId}`);
    });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
