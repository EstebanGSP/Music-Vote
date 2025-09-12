import { Router } from 'express';
import { prisma } from '../prisma.js';

export const tracks = Router();

/** GET /api/tracks/session/:sessionId */
tracks.get('/session/:sessionId', async (req, res) => {
  const sessionId = Number(req.params.sessionId);
  const list = await prisma.track.findMany({
    where: { sessionId },
    include: { votes: true, submittedBy: true },
    orderBy: [{ id: 'desc' }]
  });
  // enrichir avec compteur
  const withCount = list.map(t => ({
    id: t.id,
    artist: t.artist,
    title: t.title,
    submittedAt: t.submittedAt,
    submittedBy: { id: t.submittedBy.id, firstname: t.submittedBy.firstname, lastname: t.submittedBy.lastname },
    votesCount: t.votes.length
  }));
  res.json(withCount);
});

/** POST /api/tracks  { sessionId, artist, title } (auth) */
tracks.post('/', async (req, res) => {
  const { sessionId, artist, title } = req.body;
  if (!req.user) return res.status(401).json({ error: 'unauthorized' });
  if (!sessionId || !artist || !title) return res.status(400).json({ error: 'missing fields' });

  const session = await prisma.session.findUnique({ where: { id: Number(sessionId) } });
  if (!session) return res.status(404).json({ error: 'session not found' });

  const track = await prisma.track.create({
    data: {
      artist,
      title,
      sessionId: Number(sessionId),
      userId: req.user.id
    }
  });
  res.status(201).json(track);
});
