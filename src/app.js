import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { auth } from './routes/auth.js';
import { sessions } from './routes/sessions.js';
import { tracks } from './routes/tracks.js';
import { votes } from './routes/votes.js';
import { requireAuth } from './middleware/auth.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use(cookieParser());

/** Public (front statique) */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, '../public')));

/** API */
app.use('/api/auth', auth);
app.use('/api/sessions', sessions);
app.use(
  '/api/tracks',
  (req, res, next) => {
    // POST /tracks demande auth
    if (req.method === 'POST') return requireAuth(req, res, next);
    next();
  },
  tracks
);
app.use('/api/votes', requireAuth, votes);

/** Fallback SPA basique (si besoin) */
// app.get('*', (_, res) => res.sendFile(path.join(__dirname, '../public/index.html')));

const port = process.env.PORT || 3000;
import "./jobs/scraper.js";
app.listen(port, () => {
  console.log(`✅ Server on http://localhost:${port}`);
});
