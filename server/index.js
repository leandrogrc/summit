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
app.use(express.json({ limit: '200mb' }));
app.use(express.urlencoded({ limit: '200mb', extended: true }));

// Initialize DB if not exists
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({ candidates: [], activeCandidateId: null, winnerCandidateId: null, votingUrl: '', votingEndsAt: null }, null, 2));
}

// In-memory cache
let dbCache = null;
let writeTimer = null;

// Helper to read/write DB
const readDb = () => {
  if (dbCache) return dbCache;
  
  try {
    const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    // Ensure fields exist in legacy DBs
    if (data.activeCandidateId === undefined) data.activeCandidateId = null;
    if (data.winnerCandidateId === undefined) data.winnerCandidateId = null;
    if (data.votingUrl === undefined) data.votingUrl = '';
    if (data.votingEndsAt === undefined) data.votingEndsAt = null;
    
    // Ensure candidates have voteVersion
    if (data.candidates) {
      data.candidates.forEach(c => {
        if (c.voteVersion === undefined) c.voteVersion = 0;
      });
    }
    
    dbCache = data;
    return data;
  } catch (err) {
    console.error('Error reading DB:', err);
    return { candidates: [], activeCandidateId: null, winnerCandidateId: null, votingUrl: '', votingEndsAt: null };
  }
};

const writeDb = (data) => {
  dbCache = data; // Update cache immediately
  
  // Debounce write to disk
  if (writeTimer) clearTimeout(writeTimer);
  
  writeTimer = setTimeout(() => {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    writeTimer = null;
  }, 1000); // Write to disk at most once per second
};

// API Routes
app.get('/api/candidates', (req, res) => {
  const db = readDb();
  res.json(db.candidates);
});

app.get('/api/status', (req, res) => {
  const db = readDb();
  
  // Check if voting has ended + 5 seconds buffer
  if (db.activeCandidateId && db.votingEndsAt && Date.now() > db.votingEndsAt + 5000) {
    db.activeCandidateId = null;
    db.votingEndsAt = null;
    writeDb(db);
  }

  res.json({ 
    activeCandidateId: db.activeCandidateId,
    winnerCandidateId: db.winnerCandidateId,
    votingUrl: db.votingUrl,
    votingEndsAt: db.votingEndsAt
  });
});

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === 'admin123') {
    res.json({ success: true });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

app.post('/api/admin/active', (req, res) => {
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

app.post('/api/admin/winner', (req, res) => {
  const { id } = req.body;
  const db = readDb();
  db.winnerCandidateId = id;
  
  // If declaring a winner, ensure no active candidate
  if (id) {
    db.activeCandidateId = null;
    db.votingEndsAt = null;
  }
  
  writeDb(db);
  res.json({ 
    winnerCandidateId: id
  });
});

app.post('/api/admin/config', (req, res) => {
  const { votingUrl } = req.body;
  const db = readDb();
  db.votingUrl = votingUrl;
  writeDb(db);
  res.json({ votingUrl });
});

app.post('/api/candidates', (req, res) => {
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

app.post('/api/admin/tiebreaker', (req, res) => {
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

app.post('/api/vote', (req, res) => {
  const { id, stars } = req.body;
  const db = readDb();
  
  // Only allow voting for active candidate
  if (db.activeCandidateId !== id) {
    return res.status(403).json({ error: 'Voting is not active for this candidate' });
  }

  // Check if voting time has ended
  if (db.votingEndsAt && Date.now() > db.votingEndsAt) {
    return res.status(403).json({ error: 'Voting has ended for this candidate' });
  }

  // Validate stars
  const starValue = parseInt(stars);
  if (isNaN(starValue) || starValue < 1 || starValue > 5) {
    return res.status(400).json({ error: 'Invalid star rating. Must be between 1 and 5.' });
  }

  const candidate = db.candidates.find(c => c.id === id);
  
  if (candidate) {
    candidate.votes++;
    candidate.totalStars = (candidate.totalStars || 0) + starValue;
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
