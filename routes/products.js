const express = require('express');
const { db } = require('../database/db');

const router = express.Router();

router.get('/', (req, res) => {
  const { categorie, search } = req.query;
  let query = 'SELECT * FROM produits WHERE 1=1';
  const params = [];

  if (categorie) { query += ' AND categorie = ?'; params.push(categorie); }
  if (search) { query += ' AND nom LIKE ?'; params.push(`%${search}%`); }

  res.json(db.prepare(query).all(...params));
});

router.get('/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM produits WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Produit non trouvé' });
  res.json(product);
});

module.exports = router;
