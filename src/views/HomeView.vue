<script setup>
import { useCandidateStore } from '../stores/candidates'
import { storeToRefs } from 'pinia'
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

const store = useCandidateStore()
const { activeCandidate, hasVotedForActive, votingEndsAt, rankedCandidates, hasTie, tiedCandidateIds } = storeToRefs(store)
const { vote } = store

const selectedStars = ref(0)
const hoverStars = ref(0)
const timeLeft = ref(0)
const timerInterval = ref(null)

const averageRating = computed(() => {
  if (!activeCandidate.value || !activeCandidate.value.votes) return 0
  const total = activeCandidate.value.totalStars || 0
  return (total / activeCandidate.value.votes).toFixed(1)
})

const isVotingDisabled = computed(() => {
  return hasVotedForActive.value || timeLeft.value <= 0
})

// Check if there are ranked winners
const hasWinners = computed(() => {
  return rankedCandidates.value && rankedCandidates.value.length > 0
})

// Helper to check if a candidate is tied
const isTied = (candidateId) => {
  return tiedCandidateIds.value && tiedCandidateIds.value.includes(candidateId)
}

const updateTimer = () => {
  if (votingEndsAt.value) {
    const remaining = Math.max(0, Math.ceil((votingEndsAt.value - Date.now()) / 1000))
    timeLeft.value = remaining
  } else {
    timeLeft.value = 0
  }
}

watch(votingEndsAt, () => {
  updateTimer()
})

onMounted(() => {
  updateTimer()
  timerInterval.value = setInterval(updateTimer, 1000)
})

onUnmounted(() => {
  if (timerInterval.value) clearInterval(timerInterval.value)
})

const handleVote = () => {
  if (selectedStars.value > 0 && !isVotingDisabled.value) {
    vote(activeCandidate.value.id, selectedStars.value)
  }
}
</script>

<template>
  <div class="home">
    <div class="header">
      <img src="/logo.png" alt="Prodap Summit" class="home-logo" />
      <p class="live-indicator">🔴 AO VIVO</p>
    </div>

    <div v-if="hasWinners" class="winner-screen" key="winner">
      <div class="winner-content">
        <img src="/logo.png" alt="Summit Logo" class="winner-logo" />
        <h1 class="winner-title">{{ hasTie ? 'DESEMPATE' : 'CLASSIFICAÇÃO' }}</h1>
        
        <div class="ranking-list">
          <div 
            v-for="(candidate, index) in rankedCandidates" 
            :key="candidate.id" 
            class="ranking-item"
            :class="{ 
              'first-place': index === 0 && !hasTie,
              'tied': isTied(candidate.id)
            }"
          >
            <span class="position">{{ index + 1 }}º</span>
            <div class="ranking-image-wrapper">
              <img :src="candidate.photo || 'https://via.placeholder.com/100x100?text=?'" :alt="candidate.name" class="ranking-image" />
            </div>
            <div class="ranking-info">
              <h3 class="ranking-name">{{ candidate.name }}</h3>
              <p class="ranking-talent">{{ candidate.talent }}</p>
            </div>
            <div class="ranking-stats">
              <div class="stat-mini">
                <span class="stat-mini-value">{{ (candidate.totalStars / (candidate.votes || 1)).toFixed(1) }}</span>
                <span class="stat-mini-label">Média</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-value">{{ candidate.votes }}</span>
                <span class="stat-mini-label">Votos</span>
              </div>
            </div>
            <span v-if="isTied(candidate.id)" class="tie-badge">EMPATE</span>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="activeCandidate" class="active-container">
      <div class="card active-card">
        <div class="card-image" :style="{ backgroundImage: `url(${activeCandidate.photo || 'https://via.placeholder.com/300?text=No+Photo'})` }"></div>
        <div class="card-content">
          <h2>{{ activeCandidate.name }}</h2>
          <p class="talent">{{ activeCandidate.talent }}</p>
          
          <div v-if="timeLeft > 0" class="timer-container">
            <p class="timer-label">Tempo restante para votar:</p>
            <div class="timer-bar">
              <div class="timer-progress" :style="{ width: `${(timeLeft / 30) * 100}%` }"></div>
            </div>
            <p class="timer-value">{{ timeLeft }}s</p>
          </div>
          <div v-else class="timer-ended">
            <p>⏳ Votação Encerrada</p>
          </div>

          <div class="rating-container">
            <div class="stars" :class="{ 'read-only': isVotingDisabled }">
              <span 
                v-for="star in 5" 
                :key="star"
                class="star"
                :class="{ filled: star <= (hoverStars || selectedStars) }"
                @mouseenter="!isVotingDisabled && (hoverStars = star)"
                @mouseleave="!isVotingDisabled && (hoverStars = 0)"
                @click="!isVotingDisabled && (selectedStars = star)"
              >
                ★
              </span>
            </div>
            <p v-if="!hasVotedForActive && timeLeft > 0" class="rating-text">
              {{ selectedStars > 0 ? `${selectedStars} estrela${selectedStars > 1 ? 's' : ''}` : 'Selecione sua nota' }}
            </p>
          </div>

          <button 
            @click="handleVote" 
            class="vote-btn"
            :class="{ voted: hasVotedForActive }"
            :disabled="isVotingDisabled || selectedStars === 0"
          >
            <span v-if="hasVotedForActive">✅ Votou</span>
            <span v-else-if="timeLeft <= 0">Votação Encerrada</span>
            <span v-else>Votar</span>
          </button>
          
          <div class="stats">
            <p class="vote-count">{{ activeCandidate.votes }} voto(s)</p>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="waiting-state">
      <div class="loader"></div>
      <h2>Aguardando o próximo candidato...</h2>
      <p>Fique atento ao palco!</p>
    </div>
  </div>
</template>

<style scoped>
.header {
  text-align: center;
  margin-bottom: 3rem;
}

.home-logo {
  height: clamp(60px, 10vh, 100px);
  width: auto;
  margin-bottom: 1rem;
}

.active-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.active-card {
  width: 100%;
  max-width: 400px;
  transform: scale(1.05);
  box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
  border: 2px solid var(--primary);
}

.live-indicator {
  color: #ef4444;
  font-weight: bold;
  letter-spacing: 2px;
  animation: pulse 2s infinite;
  margin-top: 1rem;
}

.waiting-state {
  text-align: center;
  padding: 4rem;
  background: var(--surface);
  border-radius: 1rem;
  border: 1px dashed var(--border);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.loader {
  width: 48px;
  height: 48px;
  border: 5px solid var(--surface-card);
  border-bottom-color: var(--primary);
  border-radius: 50%;
  display: inline-block;
  box-sizing: border-box;
  animation: rotation 1s linear infinite;
}

@keyframes rotation {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.5; }
  100% { opacity: 1; }
}

.card {
  background: var(--surface);
  border-radius: 1rem;
  overflow: hidden;
  border: 1px solid var(--border);
}

.card-image {
  height: 300px;
  background-size: cover;
  background-position: center;
  background-color: var(--surface-card);
}

.card-content {
  padding: 1.5rem;
}

h2 {
  font-size: 1.5rem;
  margin-bottom: 0.25rem;
}

.talent {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
  font-size: 1.1rem;
}

.timer-container {
  margin-bottom: 1.5rem;
  text-align: center;
}

.timer-label {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin-bottom: 0.5rem;
}

.timer-bar {
  width: 100%;
  height: 8px;
  background: var(--surface-card);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 0.5rem;
}

.timer-progress {
  height: 100%;
  background: var(--primary);
  transition: width 1s linear;
}

.timer-value {
  font-weight: bold;
  color: var(--primary);
}

.timer-ended {
  text-align: center;
  margin-bottom: 1.5rem;
  color: var(--text-secondary);
  font-weight: bold;
}

.rating-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 1.5rem;
}

.stars {
  display: flex;
  gap: 0.5rem;
  font-size: 2.5rem;
  cursor: pointer;
}

.stars.read-only {
  cursor: default;
  opacity: 0.7;
}

.star {
  color: var(--surface-card); /* Empty star color */
  transition: color 0.2s;
  /* Add stroke or shadow if needed for visibility on dark/light backgrounds */
  text-shadow: 0 0 2px var(--border);
}

.star.filled {
  color: #fbbf24; /* Gold color */
}

.rating-text {
  margin-top: 0.5rem;
  color: var(--text-secondary);
  font-size: 0.9rem;
  min-height: 1.4em;
}

.vote-btn {
  width: 100%;
  padding: 1rem;
  background: var(--surface-card);
  color: var(--text-main);
  border-radius: 0.5rem;
  font-weight: 600;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s;
  font-size: 1.2rem;
}

.vote-btn:hover:not(:disabled) {
  background: rgba(236, 72, 153, 0.1);
  color: var(--secondary);
}

.vote-btn:active:not(:disabled) {
  transform: scale(0.95);
  background: var(--secondary);
  color: white;
}

.vote-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  background: var(--surface);
  border: 1px solid var(--primary);
  color: var(--primary);
}

.stats {
  display: flex;
  justify-content: center;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border);
}

.vote-count, .average-rating {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

@media (max-width: 640px) {
  .header {
    margin-bottom: 2rem;
  }

  h1 {
    font-size: 1.3rem;
  }
}

/* Winner Screen Styles */
.winner-screen {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0f172a;
  z-index: 1000;
  overflow: hidden;
}

.winner-content {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10;
  padding: 1rem;
  box-sizing: border-box;
  animation: popIn 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.winner-logo {
  height: clamp(3rem, 8vh, 5rem);
  width: auto;
  margin-bottom: 1vh;
  animation: float 3s ease-in-out infinite;
  filter: drop-shadow(0 0 20px rgba(251, 191, 36, 0.5));
}

.winner-title {
  font-size: clamp(2rem, 4vh, 3.5rem);
  font-weight: 900;
  color: #fbbf24;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 2vh;
  text-shadow: 0 0 30px rgba(251, 191, 36, 0.5);
  background: linear-gradient(to bottom, #fffbeb, #fbbf24);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  text-align: center;
}

.winner-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5vh;
  width: 100%;
  max-width: 400px;
}

.winner-image-wrapper {
  width: clamp(150px, 25vh, 250px);
  height: clamp(150px, 25vh, 250px);
  border-radius: 50%;
  overflow: hidden;
  border: 4px solid #fbbf24;
  box-shadow: 0 0 40px rgba(251, 191, 36, 0.6);
  flex-shrink: 0;
  margin-bottom: 1vh;
}

.winner-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.winner-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5vh;
  text-align: center;
}

.winner-name {
  font-size: clamp(1.8rem, 3.5vh, 2.5rem);
  font-weight: 900;
  color: white;
  line-height: 1.1;
  text-shadow: 0 4px 10px rgba(0,0,0,0.5);
}

.winner-talent {
  font-size: clamp(1rem, 2vh, 1.5rem);
  color: #fbbf24;
  margin-bottom: 1.5vh;
  font-weight: 300;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.winner-stats {
  display: flex;
  gap: 2rem;
  margin-top: 1vh;
}

.stat-box {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-value {
  font-size: clamp(1.5rem, 3vh, 2.5rem);
  font-weight: 800;
  color: white;
  text-shadow: 0 2px 10px rgba(0,0,0,0.5);
}

.stat-label {
  font-size: clamp(0.7rem, 1.2vh, 1rem);
  color: #cbd5e1;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  margin-top: 0.3rem;
}

/* Ranking List Styles - Mobile Optimized */
.ranking-list {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  width: 100%;
  max-width: 500px;
  max-height: 55vh;
  overflow-y: auto;
  padding: 0.5rem;
}

.ranking-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 0.75rem;
  border: 2px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
  position: relative;
}

.ranking-item.first-place {
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.2), rgba(251, 191, 36, 0.05));
  border-color: #fbbf24;
  box-shadow: 0 0 20px rgba(251, 191, 36, 0.3);
}

.ranking-item.tied {
  border-color: #ef4444;
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(239, 68, 68, 0.05));
  animation: pulse 2s infinite;
}

.position {
  font-size: clamp(1.2rem, 2.5vh, 1.8rem);
  font-weight: 800;
  color: #fbbf24;
  min-width: 2.5rem;
  text-align: center;
}

.ranking-item.first-place .position {
  font-size: clamp(1.5rem, 3vh, 2rem);
  text-shadow: 0 0 15px rgba(251, 191, 36, 0.5);
}

.ranking-image-wrapper {
  width: clamp(40px, 7vh, 60px);
  height: clamp(40px, 7vh, 60px);
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid rgba(255, 255, 255, 0.3);
  flex-shrink: 0;
}

.ranking-item.first-place .ranking-image-wrapper {
  width: clamp(50px, 8vh, 70px);
  height: clamp(50px, 8vh, 70px);
  border-color: #fbbf24;
  box-shadow: 0 0 15px rgba(251, 191, 36, 0.4);
}

.ranking-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ranking-info {
  flex: 1;
  min-width: 0;
}

.ranking-name {
  font-size: clamp(0.9rem, 1.8vh, 1.2rem);
  font-weight: 700;
  color: white;
  margin: 0 0 0.15rem 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ranking-item.first-place .ranking-name {
  font-size: clamp(1rem, 2vh, 1.4rem);
  color: #fbbf24;
}

.ranking-talent {
  font-size: clamp(0.7rem, 1.2vh, 0.9rem);
  color: #94a3b8;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ranking-stats {
  display: flex;
  gap: 1rem;
  flex-shrink: 0;
}

.stat-mini {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-mini-value {
  font-size: clamp(0.9rem, 1.6vh, 1.2rem);
  font-weight: 800;
  color: white;
}

.stat-mini-label {
  font-size: clamp(0.5rem, 0.9vh, 0.7rem);
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.tie-badge {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  background: #ef4444;
  color: white;
  padding: 0.2rem 0.5rem;
  border-radius: 0.4rem;
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  animation: pulse 1.5s infinite;
}

@keyframes popIn {
  0% { transform: scale(0.5); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

@keyframes float {
  0% { transform: translateY(0); }
  50% { transform: translateY(-15px); }
  100% { transform: translateY(0); }
}
</style>
