// src/routes/votes.js
import { Router } from 'express';
import { prisma } from '../prisma.js';

export const votes = Router();

/** POST /api/votes { trackId } (auth) → 1 vote/user/session */
votes.post('/', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'unauthorized' });

  try {
    const { trackId } = req.body;
    if (!trackId) return res.status(400).json({ error: 'trackId_required' });

    const track = await prisma.track.findUnique({ where: { id: Number(trackId) } });
    if (!track) return res.status(404).json({ error: 'track_not_found' });

    const vote = await prisma.vote.create({
      data: {
        userId: req.user.id,
        trackId: track.id,
        sessionId: track.sessionId
      }
    });

    return res.status(201).json(vote);
  } catch (e) {
    // Contrainte @@unique([userId, sessionId]) dans Prisma
    if (e.code === 'P2002') {
      return res.status(409).json({ error: 'already_voted_this_session' });
    }
    console.error('Erreur POST /votes:', e);
    return res.status(500).json({ error: 'internal_error' });
  }
});

/** GET /api/votes/can-vote/:sessionId (auth) */
votes.get('/can-vote/:sessionId', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'unauthorized' });

  try {
    const sessionId = Number(req.params.sessionId);
    if (isNaN(sessionId)) return res.status(400).json({ error: 'invalid_session_id' });

    const existing = await prisma.vote.findFirst({
      where: { userId: req.user.id, sessionId }
    });

    res.json({ canVote: !existing });
  } catch (e) {
    console.error('Erreur GET /can-vote:', e);
    res.status(500).json({ error: 'internal_error' });
  }
});
