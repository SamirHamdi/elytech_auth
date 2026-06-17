const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'elytech_jwt_secret_2024_secure_key';

function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Non authentifié' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.clearCookie('token');
    return res.status(401).json({ error: 'Session expirée, veuillez vous reconnecter' });
  }
}

function requireAdmin(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Non authentifié' });
  try {
    const user = jwt.verify(token, JWT_SECRET);
    if (user.role !== 'admin') return res.status(403).json({ error: 'Accès réservé aux administrateurs' });
    req.user = user;
    next();
  } catch {
    res.clearCookie('token');
    return res.status(401).json({ error: 'Session expirée' });
  }
}

module.exports = { requireAuth, requireAdmin, JWT_SECRET };
