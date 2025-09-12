import axios from "axios";
import { prisma } from "../prisma.js";

export async function scrapHyperplanning() {
  const url = "https://paris-02-2.hyperplanning.fr/hp/appelpanneauinformations";

  // ⚠️ Remplace par le contenu exact du Payload (onglet Network → Payload)
  const payload = "id=P3"; 

  const { data } = await axios.post(url, payload, {
    headers: {
      "Content-Type": "text/plain;charset=UTF-8",
      "Origin": "https://paris-02-2.hyperplanning.fr",
      "Referer": "https://paris-02-2.hyperplanning.fr/hp/panneauinformations.html?id=PA3",
      "User-Agent": "Mozilla/5.0"
    }
  });

  // Transformer les cours en sessions Prisma
  const date = new Date().toISOString().split("T")[0];

  for (const cours of data.listeCours) {
    await prisma.session.create({
      data: {
        subject: cours.libelle ?? "Inconnu",
        teacher: cours.prof ?? "Inconnu",
        promotion: cours.public ?? "N/A",
        classroom: String(cours.place ?? ""),
        date,
        startTime: cours.deb,
        endTime: cours.fin
      }
    });
  }

  console.log("✅ Sessions scrapées :", data.listeCours.length);
}
