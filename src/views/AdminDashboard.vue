<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useCandidateStore } from '../stores/candidates'
import { storeToRefs } from 'pinia'

const router = useRouter()
const store = useCandidateStore()
const { candidates, activeCandidateId } = storeToRefs(store)
const { setActiveCandidate } = store

onMounted(() => {
  if (!localStorage.getItem('admin_token')) {
    router.push('/admin')
  }
})

function logout() {
  localStorage.removeItem('admin_token')
  router.push('/admin')
}
</script>

<template>
  <div class="dashboard">
    <div class="header">
      <h1>Painel do Host</h1>
      <button @click="logout" class="logout-btn">Sair</button>
    </div>

    <div class="controls">
      <div class="status-card">
        <h3>Status Atual</h3>
        <p v-if="activeCandidateId">
          Candidato Ativo: <strong>{{ candidates.find(c => c.id === activeCandidateId)?.name }}</strong>
        </p>
        <p v-else>Nenhum candidato ativo (Aguardando)</p>
        <button v-if="activeCandidateId" @click="setActiveCandidate(null)" class="stop-btn">
          Parar Votação
        </button>
      </div>
    </div>

    <div class="list">
      <h3>Candidatos</h3>
      <div v-for="candidate in candidates" :key="candidate.id" class="candidate-row" :class="{ active: candidate.id === activeCandidateId }">
        <div class="info">
          <strong>{{ candidate.name }}</strong>
          <span>{{ candidate.talent }}</span>
        </div>
        <div class="actions">
          <span class="votes">{{ candidate.votes }} votos</span>
          <button 
            v-if="candidate.id !== activeCandidateId" 
            @click="setActiveCandidate(candidate.id)"
            class="start-btn"
          >
            Iniciar Votação
          </button>
          <span v-else class="active-badge">Em Andamento</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  max-width: 800px;
  margin: 0 auto;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.logout-btn {
  color: var(--text-secondary);
  text-decoration: underline;
}

.status-card {
  background: var(--surface);
  padding: 1.5rem;
  border-radius: 1rem;
  border: 1px solid var(--border);
  margin-bottom: 2rem;
  text-align: center;
}

.stop-btn {
  background: var(--secondary);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  margin-top: 1rem;
}

.candidate-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: var(--surface);
  border: 1px solid var(--border);
  margin-bottom: 0.5rem;
  border-radius: 0.5rem;
}

.candidate-row.active {
  border-color: var(--primary);
  background: rgba(139, 92, 246, 0.1);
}

.info {
  display: flex;
  flex-direction: column;
}

.info span {
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.votes {
  font-weight: bold;
}

.start-btn {
  background: var(--primary);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
}

.active-badge {
  color: var(--primary);
  font-weight: bold;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.5; }
  100% { opacity: 1; }
}
</style>
