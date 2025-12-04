<script setup>
import { useCandidateStore } from '../stores/candidates'
import { storeToRefs } from 'pinia'
import { ref, computed } from 'vue'

const store = useCandidateStore()
const { activeCandidate, hasVotedForActive } = storeToRefs(store)
const { vote } = store

const selectedStars = ref(0)
const hoverStars = ref(0)

const averageRating = computed(() => {
  if (!activeCandidate.value || !activeCandidate.value.votes) return 0
  // If totalStars is missing (legacy data), assume 0 or handle gracefully
  const total = activeCandidate.value.totalStars || 0
  return (total / activeCandidate.value.votes).toFixed(1)
})

const handleVote = () => {
  if (selectedStars.value > 0) {
    vote(activeCandidate.value.id, selectedStars.value)
  }
}
</script>

<template>
  <div class="home">
    <div class="header">
      <h1>Show de Talentos Prodap Summit</h1>
      <p>Apoie o melhor talento avaliando com estrelas.</p>
    </div>

    <div v-if="activeCandidate" class="active-container">
      <div class="card active-card">
        <div class="card-image" :style="{ backgroundImage: `url(${activeCandidate.photo || 'https://via.placeholder.com/300?text=No+Photo'})` }"></div>
        <div class="card-content">
          <h2>{{ activeCandidate.name }}</h2>
          <p class="talent">{{ activeCandidate.talent }}</p>
          
          <div class="rating-container">
            <div class="stars" :class="{ 'read-only': hasVotedForActive }">
              <span 
                v-for="star in 5" 
                :key="star"
                class="star"
                :class="{ filled: star <= (hoverStars || selectedStars) }"
                @mouseenter="!hasVotedForActive && (hoverStars = star)"
                @mouseleave="!hasVotedForActive && (hoverStars = 0)"
                @click="!hasVotedForActive && (selectedStars = star)"
              >
                ★
              </span>
            </div>
            <p v-if="!hasVotedForActive" class="rating-text">
              {{ selectedStars > 0 ? `${selectedStars} estrela${selectedStars > 1 ? 's' : ''}` : 'Selecione sua nota' }}
            </p>
          </div>

          <button 
            @click="handleVote" 
            class="vote-btn"
            :class="{ voted: hasVotedForActive }"
            :disabled="hasVotedForActive || selectedStars === 0"
          >
            <span v-if="hasVotedForActive">✅ Votado</span>
            <span v-else>Votar</span>
          </button>
          
          <div class="stats">
            <p class="vote-count">{{ activeCandidate.votes }} votos</p>
            <p class="average-rating" v-if="activeCandidate.votes > 0">
              Média: {{ averageRating }} ★
            </p>
          </div>
        </div>
      </div>
      <p class="live-indicator">🔴 AO VIVO AGORA</p>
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

h1 {
  font-size: 3rem;
  font-weight: 800;
  margin-bottom: 0.5rem;
  background: linear-gradient(to right, var(--primary), var(--secondary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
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
  justify-content: space-between;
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
    font-size: 2rem;
  }
}
</style>
