import express from 'express';
import { readDb, writeDb } from '../db.js';

const router = express.Router();

router.post('/', (req, res) => {
  const { id, stars } = req.body;
  const db = readDb();
  
  // Only allow voting for active candidate
  if (db.activeCandidateId !== id) {
    return res.status(403).json({ error: 'Votação não está ativa para este candidato' });
  }

  // Check if voting time has ended
  if (db.votingEndsAt && Date.now() > db.votingEndsAt) {
    return res.status(403).json({ error: 'Votação encerrada para este candidato' });
  }

  // Validate stars
  const starValue = parseInt(stars);
  if (isNaN(starValue) || starValue < 1 || starValue > 5) {
    return res.status(400).json({ error: 'Nota inválida. Deve estar entre 1 e 5.' });
  }

  const candidate = db.candidates.find(c => c.id === id);
  
  if (candidate) {
    candidate.votes++;
    candidate.totalStars = (candidate.totalStars || 0) + starValue;
    writeDb(db);
    res.json(candidate);
  } else {
    res.status(404).json({ error: 'Candidato não encontrado' });
  }
});

export default router;
