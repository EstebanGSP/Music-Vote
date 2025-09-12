// src/routes/auth.js
import { Router } from 'express';
import { prisma } from '../prisma.js';
import crypto from 'crypto';
import { signJwt } from '../utils/jwt.js';

export const auth = Router();

/**
 * POST /api/auth/request-login { email }
 * - Vérifie que l’email est préinscrit.
 * - Crée un AuthToken (valide 1 an) et RENVOIE directement l’URL de login (simplifié).
 */
auth.post('/request-login', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'email_required' });

    const pre = await prisma.preRegisteredUser.findUnique({ where: { email } });
    if (!pre) return res.status(403).json({ error: 'email_not_eligible' });

    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date();
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        firstname: pre.firstname,
        lastname: pre.lastname,
        promotion: pre.promotion
      }
    });

    await prisma.authToken.create({
      data: { token, userId: user.id, expiresAt }
    });

    // Pour le devoir : pas d’envoi d’email → on renvoie directement l’URL de login
    return res.json({ loginUrl: `/api/auth/login/${token}` });
  } catch (err) {
    console.error('Erreur POST /request-login:', err);
    res.status(500).json({ error: 'internal_error' });
  }
});

/** POST /api/auth/login/:token  → rend un JWT */
auth.post('/login/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const row = await prisma.authToken.findUnique({ where: { token } });

    if (!row || row.isUsed || row.expiresAt < new Date()) {
      return res.status(400).json({ error: 'token_invalid' });
    }

    await prisma.authToken.update({
      where: { id: row.id },
      data: { isUsed: true }
    });

    const user = await prisma.user.findUnique({ where: { id: row.userId } });
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() }
    });

    const jwt = signJwt({
      id: user.id,
      email: user.email,
      promotion: user.promotion,
      firstname: user.firstname,
      lastname: user.lastname
    });

    res.json({ token: jwt, user });
  } catch (err) {
    console.error('Erreur POST /login:', err);
    res.status(500).json({ error: 'internal_error' });
  }
});

/** GET /api/auth/me  */
auth.get('/me', (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'unauthorized' });
    res.json({ user: req.user });
  } catch (err) {
    console.error('Erreur GET /me:', err);
    res.status(500).json({ error: 'internal_error' });
  }
});
