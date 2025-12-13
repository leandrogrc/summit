import express from 'express';
import { readDb, writeDb } from '../db.js';

const router = express.Router();

router.get('/', (req, res) => {
  const db = readDb();
  res.json(db.candidates);
});

router.post('/', (req, res) => {
  const db = readDb();
  const newCandidate = {
    id: Date.now(),
    votes: 0,
    totalStars: 0,
    voteVersion: 0,
    ...req.body
  };
  db.candidates.push(newCandidate);
  writeDb(db);
  res.json(newCandidate);
});

router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const db = readDb();
  
  const index = db.candidates.findIndex(c => c.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Candidate not found' });
  }
  
  // Remove from candidates array
  db.candidates.splice(index, 1);
  
  // Also remove from rankedCandidateIds if present
  if (db.rankedCandidateIds) {
    db.rankedCandidateIds = db.rankedCandidateIds.filter(cid => cid !== id);
  }
  
  // Also remove from tiedCandidateIds if present
  if (db.tiedCandidateIds) {
    db.tiedCandidateIds = db.tiedCandidateIds.filter(cid => cid !== id);
  }
  
  writeDb(db);
  res.json({ success: true, id });
});

export default router;
