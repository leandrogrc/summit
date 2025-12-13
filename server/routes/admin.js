import express from 'express';
import { readDb, writeDb } from '../db.js';

const router = express.Router();

router.post('/login', (req, res) => {
  const { password } = req.body;
  if (password === 'admin123') {
    res.json({ success: true });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

router.post('/active', (req, res) => {
  const { id } = req.body;
  const db = readDb();
  db.activeCandidateId = id;
  
  if (id) {
    // Set voting end time to 30 seconds from now
    db.votingEndsAt = Date.now() + 30000;
    // Clear winner if starting new vote
    db.winnerCandidateId = null;
  } else {
    db.votingEndsAt = null;
  }
  
  writeDb(db);
  res.json({ 
    activeCandidateId: id,
    votingEndsAt: db.votingEndsAt
  });
});

router.post('/winner', (req, res) => {
  const { rankedCandidateIds, hasTie, tiedCandidateIds } = req.body;
  const db = readDb();
  
  db.rankedCandidateIds = rankedCandidateIds || [];
  db.hasTie = hasTie || false;
  db.tiedCandidateIds = tiedCandidateIds || [];
  
  // If declaring winners, ensure no active candidate
  if (rankedCandidateIds && rankedCandidateIds.length > 0) {
    db.activeCandidateId = null;
    db.votingEndsAt = null;
  }
  
  writeDb(db);
  res.json({ 
    rankedCandidateIds: db.rankedCandidateIds,
    hasTie: db.hasTie,
    tiedCandidateIds: db.tiedCandidateIds
  });
});

router.post('/config', (req, res) => {
  const { votingUrl } = req.body;
  const db = readDb();
  db.votingUrl = votingUrl;
  writeDb(db);
  res.json({ votingUrl });
});

router.post('/tiebreaker', (req, res) => {
  const { candidateIds } = req.body;
  const db = readDb();
  
  if (!Array.isArray(candidateIds)) {
    return res.status(400).json({ error: 'candidateIds must be an array' });
  }

  let updatedCount = 0;
  db.candidates.forEach(candidate => {
    if (candidateIds.includes(candidate.id)) {
      candidate.votes = 0;
      candidate.totalStars = 0;
      candidate.voteVersion = (candidate.voteVersion || 0) + 1;
      updatedCount++;
    }
  });

  writeDb(db);
  res.json({ success: true, updatedCount });
});

export default router;
