<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCandidateStore } from '../stores/candidates'
import { storeToRefs } from 'pinia'

const router = useRouter()
const store = useCandidateStore()
const { candidates, activeCandidateId, votingUrl, hasVotedForActive } = storeToRefs(store)
const { setActiveCandidate, setVotingUrl, resetVotes, setWinner, vote } = store

const selectedStars = ref(0)
const hoverStars = ref(0)

const handleVote = () => {
  if (selectedStars.value > 0 && activeCandidateId.value) {
    vote(activeCandidateId.value, selectedStars.value)
    selectedStars.value = 0 // Reset after vote
  }
}

const localVotingUrl = ref('')
const isSavingUrl = ref(false)

onMounted(() => {
  if (!localStorage.getItem('admin_token')) {
    router.push('/admin')
  }
  // Initialize local ref when store data is available
  if (votingUrl.value) {
    localVotingUrl.value = votingUrl.value
  }
})

// Watch for store updates to sync local ref if it was empty
watch(votingUrl, (newVal) => {
  if (newVal && !localVotingUrl.value) {
    localVotingUrl.value = newVal
  }
})

async function saveUrl() {
  isSavingUrl.value = true
  const success = await setVotingUrl(localVotingUrl.value)
  if (success) {
    alert('Link de votação salvo com sucesso!')
  } else {
    alert('Erro ao salvar link de votação.')
  }
  isSavingUrl.value = false
}

function logout() {
  localStorage.removeItem('admin_token')
  router.push('/admin')
}

async function declareWinner() {
  if (candidates.value.length === 0) {
    alert('Nenhum candidato cadastrado.')
    return
  }

  if (!window.confirm('Tem certeza que deseja declarar o vencedor?')) {
    return
  }

  // Calculate averages and sort
  const candidatesWithStats = candidates.value.map(c => ({
    ...c,
    average: c.votes > 0 ? c.totalStars / c.votes : 0
  }))

  // Sort by average (desc), then by votes (desc)
  candidatesWithStats.sort((a, b) => {
    if (b.average !== a.average) return b.average - a.average
    return b.votes - a.votes
  })

  const topCandidate = candidatesWithStats[0]
  
  // Check for ties
  // A tie exists if another candidate has the same average AND same votes
  const tiedCandidates = candidatesWithStats.filter(c => 
    c.id !== topCandidate.id && 
    c.average === topCandidate.average && 
    c.votes === topCandidate.votes
  )

  if (tiedCandidates.length > 0) {
    const allTied = [topCandidate, ...tiedCandidates]
    const names = allTied.map(c => c.name).join(', ')
    const confirmTiebreaker = confirm(`Empate detectado entre: ${names} (Média: ${topCandidate.average.toFixed(1)}, Votos: ${topCandidate.votes}).\n\nDeseja iniciar um desempate? Isso irá ZERAR os votos destes candidatos para uma nova votação.`)
    
    if (confirmTiebreaker) {
      const idsToReset = allTied.map(c => c.id)
      const success = await resetVotes(idsToReset)
      if (success) {
        alert('Votos resetados com sucesso! Você pode iniciar a votação para os candidatos empatados agora.')
      } else {
        alert('Erro ao resetar votos.')
      }
    }
  } else {
    // Declare winner in backend
    const success = await setWinner(topCandidate.id)
    if (success) {
      alert(`🏆 VENCEDOR: ${topCandidate.name}\n⭐ Média: ${topCandidate.average.toFixed(1)}\n🗳️ Votos: ${topCandidate.votes}`)
    } else {
      alert('Erro ao declarar vencedor.')
    }
  }
}
</script>

<template>
  <div class="dashboard">
    <div class="header">
      <h1>Painel do Host</h1>
      <button @click="logout" class="logout-btn">Sair</button>
    </div>

    <div class="controls">
      <div class="config-card">
        <h3>Configuração</h3>
        <div class="input-group">
          <label for="voting-url">Link de Votação (para QR Code)</label>
          <div class="url-input-wrapper">
            <input 
              id="voting-url" 
              v-model="localVotingUrl" 
              type="text" 
              placeholder="Ex: http://192.168.1.5:5173"
            >
            <button @click="saveUrl" :disabled="isSavingUrl" class="save-btn">
              {{ isSavingUrl ? 'Salvando...' : 'Salvar' }}
            </button>
          </div>
        </div>
      </div>

      <div class="status-card">
        <h3>Status Atual</h3>
        <p v-if="activeCandidateId">
          Candidato Ativo: <strong>{{ candidates.find(c => c.id === activeCandidateId)?.name }}</strong>
          
          <div class="admin-voting" v-if="!hasVotedForActive">
            <p class="voting-label">Votar como Admin:</p>
            <div class="stars">
              <span 
                v-for="star in 5" 
                :key="star"
                class="star"
                :class="{ filled: star <= (hoverStars || selectedStars) }"
                @mouseenter="hoverStars = star"
                @mouseleave="hoverStars = 0"
                @click="selectedStars = star"
              >
                ★
              </span>
            </div>
            <button 
              @click="handleVote" 
              class="vote-btn"
              :disabled="selectedStars === 0"
            >
              Confirmar Voto
            </button>
          </div>
          <div v-else class="admin-voted">
            ✅ Você já votou neste candidato
          </div>
        </p>
        <p v-else>Nenhum candidato ativo (Aguardando)</p>
        <button v-if="activeCandidateId" @click="setActiveCandidate(null)" class="stop-btn">
          Parar Votação
        </button>
        <button v-else @click="declareWinner" class="winner-btn">
          🏆 Declarar Vencedor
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

.controls {
  display: grid;
  gap: 1rem;
  margin-bottom: 2rem;
}

.config-card, .status-card {
  background: var(--surface);
  padding: 1.5rem;
  border-radius: 1rem;
  border: 1px solid var(--border);
}

.input-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.url-input-wrapper {
  display: flex;
  gap: 0.5rem;
}

input {
  flex: 1;
  padding: 0.5rem;
  border-radius: 0.5rem;
  border: 1px solid var(--border);
  background: var(--background);
  color: var(--text-main);
}

.save-btn {
  background: var(--primary);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
}

.stop-btn {
  background: var(--secondary);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  margin-top: 1rem;
}

.winner-btn {
  background: #fbbf24;
  color: black;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  margin-top: 1rem;
  font-weight: bold;
  width: 100%;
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

.admin-voting {
  margin-top: 1rem;
  padding: 1rem;
  background: var(--surface-card);
  border-radius: 0.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.voting-label {
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.stars {
  display: flex;
  gap: 0.25rem;
  font-size: 1.5rem;
  cursor: pointer;
}

.star {
  color: var(--border);
  transition: color 0.2s;
}

.star.filled {
  color: #fbbf24;
}

.vote-btn {
  background: var(--primary);
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 0.25rem;
  font-size: 0.9rem;
  margin-top: 0.5rem;
}

.vote-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.admin-voted {
  margin-top: 1rem;
  padding: 0.5rem;
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
  border-radius: 0.5rem;
  text-align: center;
  font-weight: 500;
}
</style>
