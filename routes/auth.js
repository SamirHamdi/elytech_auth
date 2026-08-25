const express = require('express');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../database/db');
const { requireAuth, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives, veuillez réessayer dans 15 minutes' }
});

router.post('/inscription', authLimiter, (req, res) => {
  const { email, mot_de_passe, nom, prenom } = req.body;

  if (!email || !mot_de_passe)
    return res.status(400).json({ error: 'Email et mot de passe requis' });
  if (mot_de_passe.length < 6)
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères' });
  if (!/\S+@\S+\.\S+/.test(email))
    return res.status(400).json({ error: 'Format email invalide' });

  const existing = db.prepare('SELECT id FROM utilisateurs WHERE email = ?').get(email.toLowerCase());
  if (existing) return res.status(409).json({ error: 'Cet email est déjà utilisé' });

  const hash = bcrypt.hashSync(mot_de_passe, 10);
  const result = db.prepare(
    'INSERT INTO utilisateurs (email, mot_de_passe, nom, prenom) VALUES (?, ?, ?, ?)'
  ).run(email.toLowerCase(), hash, nom || '', prenom || '');

  const token = jwt.sign(
    { id: result.lastInsertRowid, email: email.toLowerCase(), role: 'user' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000, sameSite: 'strict' });

  res.status(201).json({
    success: true,
    user: { id: result.lastInsertRowid, email: email.toLowerCase(), nom: nom || '', prenom: prenom || '', role: 'user' }
  });
});

router.post('/connexion', authLimiter, (req, res) => {
  const { email, mot_de_passe } = req.body;

  if (!email || !mot_de_passe)
    return res.status(400).json({ error: 'Email et mot de passe requis' });

  const user = db.prepare('SELECT * FROM utilisateurs WHERE email = ?').get(email.toLowerCase());
  if (!user || !bcrypt.compareSync(mot_de_passe, user.mot_de_passe))
    return res.status(401).json({ error: 'Email ou mot de passe incorrect' });

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000, sameSite: 'strict' });

  res.json({
    success: true,
    user: { id: user.id, email: user.email, nom: user.nom, prenom: user.prenom, role: user.role }
  });
});

router.post('/deconnexion', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true });
});

router.get('/moi', requireAuth, (req, res) => {
  const user = db.prepare(
    'SELECT id, email, nom, prenom, role, created_at FROM utilisateurs WHERE id = ?'
  ).get(req.user.id);
  if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
  res.json(user);
});

module.exports = router;
