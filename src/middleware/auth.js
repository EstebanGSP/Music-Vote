// src/middleware/auth.js
import { verifyJwt } from '../utils/jwt.js';

/**
 * Middleware qui protège les routes nécessitant une authentification.
 * Vérifie le header Authorization: Bearer <jwt>
 * et attache l'utilisateur décodé à req.user
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'missing_token' });
  }

  try {
    const payload = verifyJwt(token);
    if (!payload || !payload.id) {
      return res.status(401).json({ error: 'invalid_token' });
    }
    req.user = payload; // { id, email, promotion, firstname, lastname }
    next();
  } catch (err) {
    console.error('JWT verification failed:', err.message);
    return res.status(401).json({ error: 'invalid_token' });
  }
}
