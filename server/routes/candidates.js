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

export default router;
