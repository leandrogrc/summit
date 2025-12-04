import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

export const useCandidateStore = defineStore('candidates', () => {
  const candidates = ref([])
  const activeCandidateId = ref(null)
  const votedCandidateIds = ref(JSON.parse(localStorage.getItem('voted_candidates') || '[]'))

  const sortedCandidates = computed(() => {
    return [...candidates.value].sort((a, b) => b.votes - a.votes)
  })

  const activeCandidate = computed(() => {
    return candidates.value.find(c => c.id === activeCandidateId.value)
  })

  const hasVotedForActive = computed(() => {
    return activeCandidateId.value && votedCandidateIds.value.includes(activeCandidateId.value)
  })

  async function fetchCandidates() {
    try {
      const response = await fetch('/api/candidates')
      if (response.ok) {
        candidates.value = await response.json()
      }
    } catch (error) {
      console.error('Failed to fetch candidates:', error)
    }
  }

  async function fetchStatus() {
    try {
      const response = await fetch('/api/status')
      if (response.ok) {
        const data = await response.json()
        activeCandidateId.value = data.activeCandidateId
      }
    } catch (error) {
      console.error('Failed to fetch status:', error)
    }
  }

  async function addCandidate(candidate) {
    try {
      const response = await fetch('/api/candidates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(candidate)
      })
      if (response.ok) {
        const newCandidate = await response.json()
        candidates.value.push(newCandidate)
      }
    } catch (error) {
      console.error('Failed to add candidate:', error)
    }
  }

  async function vote(id, stars) {
    if (votedCandidateIds.value.includes(id)) return

    try {
      const response = await fetch('/api/vote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ id, stars })
      })
      if (response.ok) {
        const updatedCandidate = await response.json()
        const index = candidates.value.findIndex(c => c.id === id)
        if (index !== -1) {
          candidates.value[index] = updatedCandidate
        }
        
        // Track vote locally
        votedCandidateIds.value.push(id)
        localStorage.setItem('voted_candidates', JSON.stringify(votedCandidateIds.value))
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to vote')
      }
    } catch (error) {
      console.error('Failed to vote:', error)
    }
  }

  async function setActiveCandidate(id) {
    try {
      const response = await fetch('/api/admin/active', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ id })
      })
      if (response.ok) {
        const data = await response.json()
        activeCandidateId.value = data.activeCandidateId
      }
    } catch (error) {
      console.error('Failed to set active candidate:', error)
    }
  }

  // Poll for updates every 2 seconds
  setInterval(() => {
    fetchCandidates()
    fetchStatus()
  }, 2000)
  
  // Initial fetch
  fetchCandidates()
  fetchStatus()

  return { 
    candidates, 
    sortedCandidates, 
    activeCandidateId,
    activeCandidate,
    hasVotedForActive,
    addCandidate, 
    vote,
    setActiveCandidate
  }
})
