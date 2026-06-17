const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../database/db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAdmin);

// ----- Stats -----
router.get('/stats', (req, res) => {
  res.json({
    utilisateurs: db.prepare("SELECT COUNT(*) as c FROM utilisateurs WHERE role != 'admin'").get().c,
    produits: db.prepare('SELECT COUNT(*) as c FROM produits').get().c,
    commandes: db.prepare('SELECT COUNT(*) as c FROM commandes').get().c,
  });
});

// ----- Utilisateurs CRUD -----
router.get('/utilisateurs', (req, res) => {
  res.json(db.prepare('SELECT id, email, nom, prenom, role, created_at FROM utilisateurs ORDER BY created_at DESC').all());
});

router.get('/utilisateurs/:id', (req, res) => {
  const user = db.prepare('SELECT id, email, nom, prenom, role, created_at FROM utilisateurs WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
  res.json(user);
});

router.post('/utilisateurs', (req, res) => {
  const { email, mot_de_passe, nom, prenom, role } = req.body;
  if (!email || !mot_de_passe) return res.status(400).json({ error: 'Email et mot de passe requis' });
  if (!/\S+@\S+\.\S+/.test(email)) return res.status(400).json({ error: 'Format email invalide' });

  if (db.prepare('SELECT id FROM utilisateurs WHERE email = ?').get(email.toLowerCase()))
    return res.status(409).json({ error: 'Email déjà utilisé' });

  const safeRole = ['admin', 'user'].includes(role) ? role : 'user';
  const hash = bcrypt.hashSync(mot_de_passe, 10);
  const result = db.prepare(
    'INSERT INTO utilisateurs (email, mot_de_passe, nom, prenom, role) VALUES (?, ?, ?, ?, ?)'
  ).run(email.toLowerCase(), hash, nom || '', prenom || '', safeRole);

  res.status(201).json({ id: result.lastInsertRowid, email: email.toLowerCase(), nom: nom || '', prenom: prenom || '', role: safeRole });
});

router.put('/utilisateurs/:id', (req, res) => {
  const user = db.prepare('SELECT * FROM utilisateurs WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

  const { email, mot_de_passe, nom, prenom, role } = req.body;

  if (email && email.toLowerCase() !== user.email) {
    if (db.prepare('SELECT id FROM utilisateurs WHERE email = ? AND id != ?').get(email.toLowerCase(), req.params.id))
      return res.status(409).json({ error: 'Email déjà utilisé' });
  }

  const newHash = mot_de_passe ? bcrypt.hashSync(mot_de_passe, 10) : user.mot_de_passe;
  const safeRole = ['admin', 'user'].includes(role) ? role : user.role;

  db.prepare('UPDATE utilisateurs SET email=?, mot_de_passe=?, nom=?, prenom=?, role=? WHERE id=?')
    .run(email ? email.toLowerCase() : user.email, newHash, nom ?? user.nom, prenom ?? user.prenom, safeRole, req.params.id);

  res.json({ success: true });
});

router.delete('/utilisateurs/:id', (req, res) => {
  if (parseInt(req.params.id) === req.user.id)
    return res.status(400).json({ error: 'Impossible de supprimer votre propre compte' });

  const result = db.prepare('DELETE FROM utilisateurs WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
  res.json({ success: true });
});

// ----- Produits CRUD -----
router.get('/produits', (req, res) => {
  res.json(db.prepare('SELECT * FROM produits ORDER BY created_at DESC').all());
});

router.get('/produits/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM produits WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Produit non trouvé' });
  res.json(product);
});

router.post('/produits', (req, res) => {
  const { nom, description, prix, categorie, stock, image } = req.body;
  if (!nom || prix == null) return res.status(400).json({ error: 'Nom et prix requis' });
  if (isNaN(prix) || prix < 0) return res.status(400).json({ error: 'Prix invalide' });

  const result = db.prepare(
    'INSERT INTO produits (nom, description, prix, categorie, stock, image) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(nom, description || '', parseFloat(prix), categorie || '', parseInt(stock) || 0, image || '');

  res.status(201).json({ id: result.lastInsertRowid, nom, prix: parseFloat(prix), categorie, stock: parseInt(stock) || 0 });
});

router.put('/produits/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM produits WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Produit non trouvé' });

  const { nom, description, prix, categorie, stock, image } = req.body;

  db.prepare('UPDATE produits SET nom=?, description=?, prix=?, categorie=?, stock=?, image=? WHERE id=?')
    .run(
      nom ?? product.nom,
      description ?? product.description,
      prix != null ? parseFloat(prix) : product.prix,
      categorie ?? product.categorie,
      stock != null ? parseInt(stock) : product.stock,
      image ?? product.image,
      req.params.id
    );

  res.json({ success: true });
});

router.delete('/produits/:id', (req, res) => {
  const result = db.prepare('DELETE FROM produits WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Produit non trouvé' });
  res.json({ success: true });
});

module.exports = router;
