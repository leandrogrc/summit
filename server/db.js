import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'db.json');

// Initialize DB if not exists
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({ 
    candidates: [], 
    activeCandidateId: null, 
    rankedCandidateIds: [],
    hasTie: false,
    tiedCandidateIds: [],
    votingUrl: '', 
    votingEndsAt: null 
  }, null, 2));
}

// In-memory cache
let dbCache = null;
let writeTimer = null;

// Helper to read/write DB
export const readDb = () => {
  if (dbCache) return dbCache;
  
  try {
    const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    // Ensure fields exist in legacy DBs
    if (data.activeCandidateId === undefined) data.activeCandidateId = null;
    // Migrate from old winnerCandidateId to new rankedCandidateIds
    if (data.winnerCandidateId !== undefined) {
      data.rankedCandidateIds = data.winnerCandidateId ? [data.winnerCandidateId] : [];
      delete data.winnerCandidateId;
    }
    if (data.rankedCandidateIds === undefined) data.rankedCandidateIds = [];
    if (data.hasTie === undefined) data.hasTie = false;
    if (data.tiedCandidateIds === undefined) data.tiedCandidateIds = [];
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
    return { candidates: [], activeCandidateId: null, rankedCandidateIds: [], hasTie: false, tiedCandidateIds: [], votingUrl: '', votingEndsAt: null };
  }
};

export const writeDb = (data) => {
  dbCache = data; // Update cache immediately
  
  // Debounce write to disk
  if (writeTimer) clearTimeout(writeTimer);
  
  writeTimer = setTimeout(() => {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    writeTimer = null;
  }, 1000); // Write to disk at most once per second
};
