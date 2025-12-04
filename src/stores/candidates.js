import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

export const useCandidateStore = defineStore('candidates', () => {
  const candidates = ref([])
  const activeCandidateId = ref(null)
  const votingUrl = ref('')
  const votingEndsAt = ref(null)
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
        votingUrl.value = data.votingUrl || ''
        votingEndsAt.value = data.votingEndsAt
      }
    } catch (error) {
      console.error('Failed to fetch status:', error)
    }
  }

  async function addCandidate(candidate, onProgress) {
    console.log('Starting upload for candidate:', candidate.name)
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', '/api/candidates')
      xhr.setRequestHeader('Content-Type', 'application/json')

      if (xhr.upload && onProgress) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100)
            console.log('Upload progress:', percentComplete)
            onProgress(percentComplete)
          }
        }
      }

      xhr.onload = async () => {
        console.log('Upload finished. Status:', xhr.status)
        if (xhr.status >= 200 && xhr.status < 300) {
          const newCandidate = JSON.parse(xhr.responseText)
          candidates.value.push(newCandidate)
          resolve(true)
        } else {
          console.error('Failed to add candidate:', xhr.status, xhr.responseText)
          alert(`Erro ao cadastrar candidato: ${xhr.status} - ${xhr.responseText}`)
          resolve(false)
        }
      }

      xhr.onerror = () => {
        console.error('Failed to add candidate: Network Error')
        alert('Erro ao cadastrar candidato: Network Error')
        resolve(false)
      }

      xhr.send(JSON.stringify(candidate))
    })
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
        votingEndsAt.value = data.votingEndsAt
      }
    } catch (error) {
      console.error('Failed to set active candidate:', error)
    }
  }

  async function setVotingUrl(url) {
    try {
      const response = await fetch('/api/admin/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ votingUrl: url })
      })
      if (response.ok) {
        const data = await response.json()
        votingUrl.value = data.votingUrl
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to set voting URL:', error)
      return false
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
    votingUrl,
    votingEndsAt,
    addCandidate, 
    vote,
    setActiveCandidate,
    setVotingUrl
  }
})
