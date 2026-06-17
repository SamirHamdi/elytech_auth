const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const { initDB } = require('./database/db');

const app = express();
const PORT = process.env.PORT || 3000;

initDB();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname)));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/produits', require('./routes/products'));

app.get('/', (req, res) => res.redirect('/page_accueil.html'));

app.listen(PORT, () => {
  console.log(`Elytech démarré sur http://localhost:${PORT}`);
});
