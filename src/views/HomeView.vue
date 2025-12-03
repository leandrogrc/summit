<script setup>
import { useCandidateStore } from '../stores/candidates'
import { storeToRefs } from 'pinia'

const store = useCandidateStore()
const { sortedCandidates } = storeToRefs(store)
const { vote } = store
</script>

<template>
  <div class="home">
    <div class="header">
      <h1>Show de Talentos Prodap Summit</h1>
      <p>Apoie o melhor talento deixando seu like.</p>
    </div>

    <div v-if="sortedCandidates.length === 0" class="empty-state">
      <p>Nenhum candidato ainda. Seja o primeiro a participar!</p>
      <RouterLink to="/register" class="cta-button">Inscreva-se Agora</RouterLink>
    </div>

    <div v-else class="grid">
      <div v-for="candidate in sortedCandidates" :key="candidate.id" class="card">
        <div class="card-image" :style="{ backgroundImage: `url(${candidate.photo || 'https://via.placeholder.com/300?text=No+Photo'})` }"></div>
        <div class="card-content">
          <h2>{{ candidate.name }}</h2>
          <p class="talent">{{ candidate.talent }}</p>
          <button @click="vote(candidate.id)" class="vote-btn">
            ❤️ {{ candidate.votes }} Curtidas
          </button>
        </div>
      </div>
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

.empty-state {
  text-align: center;
  padding: 4rem;
  background: var(--surface);
  border-radius: 1rem;
  border: 1px dashed var(--border);
}

.cta-button {
  display: inline-block;
  margin-top: 1rem;
  padding: 0.75rem 1.5rem;
  background: var(--primary);
  color: white;
  text-decoration: none;
  border-radius: 0.5rem;
  font-weight: 600;
  transition: background 0.2s;
}

.cta-button:hover {
  background: var(--primary-hover);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 2rem;
  padding-bottom: 2rem;
}

@media (max-width: 640px) {
  .header {
    margin-bottom: 2rem;
  }

  h1 {
    font-size: 2rem;
  }

  .grid {
    grid-template-columns: 1fr; /* Full width cards on mobile */
    gap: 1rem;
  }

  .card-image {
    height: 250px; /* Taller images on mobile */
  }
}

.card {
  background: var(--surface);
  border-radius: 1rem;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
  border: 1px solid var(--border);
}

.card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px -5px rgb(0 0 0 / 0.2);
}

.card-image {
  height: 200px;
  background-size: cover;
  background-position: center;
  background-color: var(--surface-card);
}

.card-content {
  padding: 1.5rem;
}

h2 {
  font-size: 1.25rem;
  margin-bottom: 0.25rem;
}

.talent {
  color: var(--text-secondary);
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.vote-btn {
  width: 100%;
  padding: 0.75rem;
  background: var(--surface-card);
  color: var(--text-main);
  border-radius: 0.5rem;
  font-weight: 600;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s;
}

.vote-btn:hover {
  background: rgba(236, 72, 153, 0.1);
  color: var(--secondary);
}

.vote-btn:active {
  transform: scale(0.95);
  background: var(--secondary);
  color: white;
}
</style>
