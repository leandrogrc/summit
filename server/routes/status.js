import express from 'express';
import { readDb, writeDb } from '../db.js';

const router = express.Router();

router.get('/', (req, res) => {
  const db = readDb();
  
  // Check if voting has ended + 5 seconds buffer
  if (db.activeCandidateId && db.votingEndsAt && Date.now() > db.votingEndsAt + 5000) {
    db.activeCandidateId = null;
    db.votingEndsAt = null;
    writeDb(db);
  }

  res.json({ 
    activeCandidateId: db.activeCandidateId,
    rankedCandidateIds: db.rankedCandidateIds || [],
    hasTie: db.hasTie || false,
    tiedCandidateIds: db.tiedCandidateIds || [],
    votingUrl: db.votingUrl,
    votingEndsAt: db.votingEndsAt
  });
});

export default router;
