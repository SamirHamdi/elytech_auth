const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const db = new Database(path.join(__dirname, '../elytech.db'));
db.pragma('journal_mode = WAL');

function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS utilisateurs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      mot_de_passe TEXT NOT NULL,
      nom TEXT DEFAULT '',
      prenom TEXT DEFAULT '',
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS produits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom TEXT NOT NULL,
      description TEXT DEFAULT '',
      prix REAL NOT NULL,
      categorie TEXT DEFAULT '',
      stock INTEGER DEFAULT 0,
      image TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS commandes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      utilisateur_id INTEGER REFERENCES utilisateurs(id),
      total REAL DEFAULT 0,
      statut TEXT DEFAULT 'en_attente',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const admin = db.prepare('SELECT id FROM utilisateurs WHERE email = ?').get('admin@elytech.com');
  if (!admin) {
    const hash = bcrypt.hashSync('Admin123!', 10);
    db.prepare('INSERT INTO utilisateurs (email, mot_de_passe, nom, prenom, role) VALUES (?, ?, ?, ?, ?)')
      .run('admin@elytech.com', hash, 'Admin', 'Elytech', 'admin');
    console.log('Compte admin créé → email: admin@elytech.com | mot de passe: Admin123!');
  }

  const testUser = db.prepare('SELECT id FROM utilisateurs WHERE email = ?').get('user@elytech.com');
  if (!testUser) {
    const hash = bcrypt.hashSync('User1234!', 10);
    db.prepare('INSERT INTO utilisateurs (email, mot_de_passe, nom, prenom, role) VALUES (?, ?, ?, ?, ?)')
      .run('user@elytech.com', hash, 'Test', 'Utilisateur', 'user');
    console.log('Compte utilisateur créé → email: user@elytech.com | mot de passe: User1234!');
  }

  const produitCount = db.prepare('SELECT COUNT(*) as count FROM produits').get();
  if (produitCount.count === 0) {
    const insert = db.prepare(
      'INSERT INTO produits (nom, description, prix, categorie, stock, image) VALUES (?, ?, ?, ?, ?, ?)'
    );
    [
      ['PC Gamer RTX 4080', 'Tour gaming haute performance – RTX 4080, i9-13900K, 32GB DDR5', 2499.99, 'Ordinateurs fixes', 5, ''],
      ['Laptop Asus ROG G15', 'PC portable gaming 15.6" FHD 165Hz – RTX 3070, Ryzen 9', 1599.99, 'Ordinateurs portables', 8, ''],
      ['Samsung Galaxy Tab S9', 'Tablette 11" AMOLED – Snapdragon 8 Gen 2, 256GB', 799.99, 'Tablettes', 12, ''],
      ['Corsair Vengeance 32GB DDR5', 'Kit mémoire DDR5-6000 32GB (2×16GB) CL30', 189.99, 'Composants', 20, ''],
      ['RTX 4070 Super 12GB', 'Carte graphique NVIDIA GeForce RTX 4070 Super 12GB GDDR6X', 649.99, 'Composants', 3, ''],
    ].forEach(p => insert.run(...p));
  }
}

module.exports = { db, initDB };
