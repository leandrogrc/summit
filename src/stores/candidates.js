import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

export const useCandidateStore = defineStore('candidates', () => {
  const candidates = ref([])

  const sortedCandidates = computed(() => {
    return [...candidates.value].sort((a, b) => b.votes - a.votes)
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

  async function vote(id) {
    try {
      const response = await fetch('/api/vote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ id })
      })
      if (response.ok) {
        const updatedCandidate = await response.json()
        const index = candidates.value.findIndex(c => c.id === id)
        if (index !== -1) {
          candidates.value[index] = updatedCandidate
        }
      }
    } catch (error) {
      console.error('Failed to vote:', error)
    }
  }

  // Poll for updates every 2 seconds
  setInterval(fetchCandidates, 2000)
  
  // Initial fetch
  fetchCandidates()

  return { candidates, sortedCandidates, addCandidate, vote }
})
