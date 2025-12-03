import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json());

// Initialize DB if not exists
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({ candidates: [] }, null, 2));
}

// Helper to read/write DB
const readDb = () => JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
const writeDb = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));

// API Routes
app.get('/api/candidates', (req, res) => {
  const db = readDb();
  res.json(db.candidates);
});

app.post('/api/candidates', (req, res) => {
  const db = readDb();
  const newCandidate = {
    id: Date.now(),
    votes: 0,
    ...req.body
  };
  db.candidates.push(newCandidate);
  writeDb(db);
  res.json(newCandidate);
});

app.post('/api/vote', (req, res) => {
  const { id } = req.body;
  const db = readDb();
  const candidate = db.candidates.find(c => c.id === id);
  
  if (candidate) {
    candidate.votes++;
    writeDb(db);
    res.json(candidate);
  } else {
    res.status(404).json({ error: 'Candidate not found' });
  }
});

// Serve static files from dist in production
const distPath = path.join(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/.*/, (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://0.0.0.0:${PORT}`);
});
