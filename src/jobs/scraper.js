// src/jobs/scraper.js
import 'dotenv/config';
import cron from 'node-cron';
import axios from 'axios';
import { prisma } from '../prisma.js';

// Convertit "12/09/2025 14:10:47" -> "2025-09-12"
function toISODate(frDateTime) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(frDateTime || '');
  if (!m) return new Date().toISOString().split('T')[0];
  const [, dd, mm, yyyy] = m;
  return `${yyyy}-${mm}-${dd}`;
}

async function scrapHyperplanning() {
  const url = 'https://paris-02-2.hyperplanning.fr/hp/appelpanneauinformations';

  // ✅ payload correct (JSON) d’après DevTools
  const payload = { id: 'PA3', init: true };

  const { data } = await axios.post(url, payload, {
    headers: {
      'Content-Type': 'application/json',
      'Origin': 'https://paris-02-2.hyperplanning.fr',
      'Referer': 'https://paris-02-2.hyperplanning.fr/hp/panneauinformations.html?id=PA3',
      'User-Agent': 'Mozilla/5.0',
    },
    timeout: 15000,
  });

  const count = Array.isArray(data?.listeCours) ? data.listeCours.length : 0;
  console.log('📥 Réponse Hyperplanning :', count);

  if (!Array.isArray(data?.listeCours) || count === 0) {
    console.error('⚠️ Pas de listeCours dans la réponse !');
    return;
  }

  const dateJour = toISODate(data?.parametres?.date?.V);

  // Supprimer les anciennes sessions de ce jour
  await prisma.session.deleteMany({ where: { date: dateJour } });

  let inserted = 0;

  for (const cours of data.listeCours) {
    const subject = cours.mat ?? 'Inconnu';
    const teacher =
      Array.isArray(cours.prof) && cours.prof.length > 0
        ? cours.prof.join(', ')
        : 'Inconnu';
    const promotion =
      Array.isArray(cours.pub) && cours.pub.length > 0
        ? cours.pub.join(', ')
        : 'N/A';
    const classroom =
      Array.isArray(cours.sal) && cours.sal.length > 0
        ? cours.sal.join(', ')
        : String(cours.place ?? '');

    await prisma.session.create({
      data: {
        subject,
        teacher,
        promotion,
        classroom,
        date: dateJour,
        startTime: cours.deb,
        endTime: cours.fin,
      },
    });

    inserted++;
  }

  console.log('✅ Sessions insérées :', inserted);
}

// Planifié tous les jours à 8h45
cron.schedule('45 8 * * *', async () => {
  console.log('⏳ Scraping Hyperplanning...');
  try {
    await scrapHyperplanning();
  } catch (e) {
    console.error('Scraping failed:', e);
  }
});

// Test manuel: `node src/jobs/scraper.js`
if (process.argv[1].includes('scraper.js')) {
  (async () => {
    try {
      console.log('DATABASE_URL =', process.env.DATABASE_URL);
      await scrapHyperplanning();
    } finally {
      await prisma.$disconnect(); // important sous Windows
    }
  })();
}
