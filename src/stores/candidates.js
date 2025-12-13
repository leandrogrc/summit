import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

export const useCandidateStore = defineStore('candidates', () => {
  const candidates = ref([])
  const activeCandidateId = ref(null)
  const rankedCandidateIds = ref([])
  const hasTie = ref(false)
  const tiedCandidateIds = ref([])
  const votingUrl = ref('')
  const votingEndsAt = ref(null)
  
  // votedRecords maps candidateId -> voteVersion
  const votedRecords = ref(JSON.parse(localStorage.getItem('voted_records') || '{}'))

  // Migration: If we have the old array format, migrate it to the new object format (version 0)
  if (!localStorage.getItem('voted_records') && localStorage.getItem('voted_candidates')) {
    try {
      const oldIds = JSON.parse(localStorage.getItem('voted_candidates'))
      if (Array.isArray(oldIds)) {
        const newRecords = {}
        oldIds.forEach(id => newRecords[id] = 0)
        votedRecords.value = newRecords
        localStorage.setItem('voted_records', JSON.stringify(newRecords))
      }
      localStorage.removeItem('voted_candidates')
    } catch (e) {
      console.error('Error migrating voted_candidates:', e)
    }
  }

  const sortedCandidates = computed(() => {
    return [...candidates.value].sort((a, b) => b.votes - a.votes)
  })

  const activeCandidate = computed(() => {
    return candidates.value.find(c => c.id === activeCandidateId.value)
  })

  // Returns array of ranked candidates (full objects)
  const rankedCandidates = computed(() => {
    return rankedCandidateIds.value
      .map(id => candidates.value.find(c => c.id === id))
      .filter(Boolean)
  })

  const hasVotedForActive = computed(() => {
    if (!activeCandidateId.value || !activeCandidate.value) return false
    
    const lastVotedVersion = votedRecords.value[activeCandidateId.value]
    // If undefined, we haven't voted.
    // If defined, check if it matches current version.
    return lastVotedVersion === (activeCandidate.value.voteVersion || 0)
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
        rankedCandidateIds.value = data.rankedCandidateIds || []
        hasTie.value = data.hasTie || false
        tiedCandidateIds.value = data.tiedCandidateIds || []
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
    const candidate = candidates.value.find(c => c.id === id)
    if (!candidate) return

    const currentVersion = candidate.voteVersion || 0
    // Check if already voted for this version
    if (votedRecords.value[id] === currentVersion) return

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
        
        // Track vote locally with version
        votedRecords.value[id] = updatedCandidate.voteVersion || 0
        localStorage.setItem('voted_records', JSON.stringify(votedRecords.value))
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

  async function declareWinners(rankedIds, hasTieFlag = false, tiedIds = []) {
    try {
      const response = await fetch('/api/admin/winner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          rankedCandidateIds: rankedIds, 
          hasTie: hasTieFlag, 
          tiedCandidateIds: tiedIds 
        })
      })
      if (response.ok) {
        const data = await response.json()
        rankedCandidateIds.value = data.rankedCandidateIds
        hasTie.value = data.hasTie
        tiedCandidateIds.value = data.tiedCandidateIds
        // Clear active candidate when declaring winners
        if (rankedIds && rankedIds.length > 0) {
          activeCandidateId.value = null
          votingEndsAt.value = null
        }
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to declare winners:', error)
      return false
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

  async function resetVotes(candidateIds) {
    try {
      const response = await fetch('/api/admin/tiebreaker', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ candidateIds })
      })
      if (response.ok) {
        // Refresh candidates to show reset votes
        await fetchCandidates()
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to reset votes:', error)
      return false
    }
  }

  // Polling logic
  let pollInterval = null

  const startPolling = () => {
    if (pollInterval) return
    fetchCandidates()
    fetchStatus()
    pollInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchCandidates()
        fetchStatus()
      }
    }, 5000)
  }

  const stopPolling = () => {
    if (pollInterval) {
      clearInterval(pollInterval)
      pollInterval = null
    }
  }

  // Handle visibility change to pause/resume polling more aggressively if needed
  // But the interval check above handles the "don't fetch if hidden" case.
  // We can also stop the interval entirely if hidden for a long time, but keeping it simple for now.
  
  // Start polling
  startPolling()

  async function deleteCandidate(id) {
    try {
      const response = await fetch(`/api/candidates/${id}`, {
        method: 'DELETE'
      })
      if (response.ok) {
        // Remove from local array
        const index = candidates.value.findIndex(c => c.id === id)
        if (index !== -1) {
          candidates.value.splice(index, 1)
        }
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to delete candidate:', error)
      return false
    }
  }

  return { 
    candidates, 
    sortedCandidates, 
    activeCandidateId,
    activeCandidate,
    rankedCandidateIds,
    rankedCandidates,
    hasTie,
    tiedCandidateIds,
    hasVotedForActive,
    votingUrl,
    votingEndsAt,
    addCandidate, 
    vote,
    setActiveCandidate,
    declareWinners,
    setVotingUrl,
    resetVotes,
    deleteCandidate
  }
})
