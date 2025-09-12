// src/routes/sessions.js
import { Router } from 'express';
import { prisma } from '../prisma.js';

export const sessions = Router();

function todayYMD() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** GET /api/sessions/today (option ?promotion=BUT1) */
sessions.get('/today', async (req, res) => {
  try {
    const date = todayYMD();
    const where = { date };
    if (req.query.promotion) {
      where.promotion = String(req.query.promotion);
    }

    const list = await prisma.session.findMany({
      where,
      orderBy: [{ startTime: 'asc' }]
    });

    res.json(list);
  } catch (err) {
    console.error('Erreur GET /today:', err);
    res.status(500).json({ error: 'internal_error' });
  }
});

/** GET /api/sessions/:id */
sessions.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'invalid_id' });

    const s = await prisma.session.findUnique({ where: { id } });
    if (!s) return res.status(404).json({ error: 'not_found' });

    res.json(s);
  } catch (err) {
    console.error('Erreur GET /:id:', err);
    res.status(500).json({ error: 'internal_error' });
  }
});
