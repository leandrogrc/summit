<script setup>
import { useCandidateStore } from '../stores/candidates'
import { storeToRefs } from 'pinia'
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import QRCode from 'qrcode'

import confetti from 'canvas-confetti'

const store = useCandidateStore()
const { activeCandidate, votingUrl, votingEndsAt, rankedCandidates, hasTie, tiedCandidateIds } = storeToRefs(store)

const qrCodeUrl = ref('')
const timeLeft = ref(0)
const timerInterval = ref(null)

const backgroundImage = computed(() => {
  return activeCandidate.value?.photo 
    ? `url(${activeCandidate.value.photo})` 
    : 'none'
})

// Check if there are ranked winners
const hasWinners = computed(() => {
  return rankedCandidates.value && rankedCandidates.value.length > 0
})

// Helper to check if a candidate is tied
const isTied = (candidateId) => {
  return tiedCandidateIds.value && tiedCandidateIds.value.includes(candidateId)
}

const generateQrCode = async () => {
  if (votingUrl.value) {
    try {
      qrCodeUrl.value = await QRCode.toDataURL(votingUrl.value, {
        width: 200,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      })
    } catch (err) {
      console.error('Error generating QR code:', err)
    }
  }
}

const updateTimer = () => {
  if (votingEndsAt.value) {
    const remaining = Math.max(0, Math.ceil((votingEndsAt.value - Date.now()) / 1000))
    timeLeft.value = remaining
  } else {
    timeLeft.value = 0
  }
}

const launchConfetti = () => {
  const duration = 5 * 1000
  const animationEnd = Date.now() + duration
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 2000 }

  const randomInRange = (min, max) => Math.random() * (max - min) + min

  const isMobile = window.innerWidth < 768
  const particleMultiplier = isMobile ? 0.15 : 0.5
  const intervalTime = isMobile ? 800 : 400

  const interval = setInterval(function() {
    const timeLeft = animationEnd - Date.now()

    if (timeLeft <= 0) {
      return clearInterval(interval)
    }

    const particleCount = 50 * (timeLeft / duration) * particleMultiplier
    // since particles fall down, start a bit higher than random
    confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } })
    confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } })
  }, intervalTime)
}

watch(votingUrl, generateQrCode)
watch(votingEndsAt, updateTimer)
watch(rankedCandidates, (newVal) => {
  if (newVal && newVal.length > 0) {
    launchConfetti()
  }
}, { immediate: true })

onMounted(() => {
  generateQrCode()
  updateTimer()
  timerInterval.value = setInterval(updateTimer, 1000)
  if (rankedCandidates.value && rankedCandidates.value.length > 0) {
    launchConfetti()
  }
})

onUnmounted(() => {
  if (timerInterval.value) clearInterval(timerInterval.value)
})
</script>

<template>
  <div class="live-view">
    <!-- Portrait Warning Overlay -->
    <div class="portrait-warning">
      <div class="warning-content">
        <div class="rotate-icon">⟳</div>
        <h1>Gire seu dispositivo</h1>
        <p>Esta visualização foi otimizada para telas horizontais.</p>
      </div>
    </div>

    <transition name="fade" mode="out-in">
      <div v-if="activeCandidate" class="content-wrapper" key="active">
        <!-- Background with blur effect -->

        
        <div class="main-content">
          <div class="left-panel">
            <div class="status-badge">
              <span class="pulse">●</span> AO VIVO
            </div>
            
            <div class="info-group">
              <h1 class="name">{{ activeCandidate.name }}</h1>
              <h2 class="talent">{{ activeCandidate.talent }}</h2>
            </div>
            
            <div class="voting-cta">
              <div class="cta-content">
                <div>
                  <p class="cta-text">Votação Aberta</p>
                  <p class="cta-subtext">Escaneie para votar!</p>
                  <div class="stars-decoration">
                    <span v-for="i in 5" :key="i" class="star">★</span>
                  </div>
                </div>
                <div v-if="qrCodeUrl" class="qr-code-container">
                  <img :src="qrCodeUrl" alt="QR Code para votação" class="qr-code" />
                </div>
              </div>
            </div>

            <div v-if="timeLeft > 0" class="countdown-timer">
              <div class="timer-box">
                <span class="timer-number">{{ timeLeft }}</span>
                <span class="timer-label">segundos</span>
              </div>
            </div>
            <div v-else class="countdown-ended">
              <p>Votação Encerrada</p>
            </div>
          </div>
          
          <div class="right-panel">
            <div class="image-frame">
              <img :src="activeCandidate.photo || 'https://via.placeholder.com/800x800?text=No+Photo'" :alt="activeCandidate.name" class="candidate-image" />
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="hasWinners" class="winner-screen" key="winner">
        <div class="confetti-container"></div>
        <div class="winner-content">
          <img src="/logo.png" alt="Summit Logo" class="winner-logo" />
          <h1 class="winner-title">{{ hasTie ? 'DESEMPATE EM ANDAMENTO' : 'CLASSIFICAÇÃO FINAL' }}</h1>
          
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
      
      <div v-else class="waiting-screen" key="waiting">
        <div class="logo-container-centered">
          <img src="/logo.png" alt="Prodap Summit" class="waiting-logo-centered" />
          <p>Show de Talentos</p>
        </div>
        <div class="waiting-content">
          <div class="waiting-info">
            <div class="loader-container">
              <div class="loader"></div>
            </div>
            <p class="waiting-text">Aguardando o próximo candidato...</p>
          </div>
          
          <div v-if="qrCodeUrl" class="waiting-qr">
            <p>Prepare-se para votar:</p>
            <img :src="qrCodeUrl" alt="QR Code para votação" class="qr-code-waiting" />
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&display=swap');

.live-view {
  width: 100vw;
  height: 100vh;
  background-color: transparent;
  color: white;
  overflow: hidden;
  font-family: 'Outfit', sans-serif;
  position: fixed;
  top: 0;
  left: 0;
  z-index: 100;
  box-sizing: border-box;
}

/* Portrait Warning Styles */
.portrait-warning {
  display: none; /* Hidden by default */
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: #0f172a;
  z-index: 9999;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 2rem;
}

.warning-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
}

.rotate-icon {
  font-size: 4rem;
  animation: rotate 2s infinite ease-in-out;
}

.portrait-warning h1 {
  font-size: 2rem;
  font-weight: 800;
  color: #fbbf24;
}

.portrait-warning p {
  color: #cbd5e1;
  font-size: 1.2rem;
}

@keyframes rotate {
  0% { transform: rotate(0deg); }
  25% { transform: rotate(-90deg); }
  50% { transform: rotate(-90deg); }
  100% { transform: rotate(0deg); }
}

/* Show warning only on portrait screens */
@media (orientation: portrait) {
  .portrait-warning {
    display: flex;
  }
  
  /* Hide main content when warning is shown to prevent scrolling/interaction */
  .content-wrapper, .waiting-screen {
    display: none !important;
  }
}

.content-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4rem;
  box-sizing: border-box;
}





.main-content {
  position: relative;
  z-index: 10;
  display: flex;
  width: 100%;
  max-width: 1800px;
  height: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
}

.left-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  height: 100%;
  animation: slideInLeft 0.8s ease-out;
  min-width: 0; /* Prevent flex item from overflowing */
  padding-right: 1rem;
}

.right-panel {
  flex: 0 0 auto; /* Don't grow, don't shrink arbitrarily */
  width: 45%; /* Fixed percentage width */
  max-width: 600px; /* Max width cap */
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: slideInRight 0.8s ease-out;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
  padding: 0.5rem 1.5rem;
  border-radius: 2rem;
  font-weight: 800;
  font-size: clamp(1rem, 1.5vw, 1.5rem);
  letter-spacing: 0.1em;
  border: 1px solid rgba(239, 68, 68, 0.4);
  align-self: flex-start;
  margin-bottom: clamp(1rem, 3vh, 3rem);
  backdrop-filter: blur(10px);
}

.pulse {
  animation: pulse 1.5s infinite;
}

.name {
  font-size: clamp(3rem, 7vw, 6rem); /* Reduced max size slightly */
  font-weight: 800;
  line-height: 1.1;
  margin-bottom: 0.5rem;
  background: linear-gradient(to right, #ffffff, #e2e8f0);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 10px 30px rgba(0,0,0,0.5);
  word-wrap: break-word;
}

.talent {
  font-size: clamp(1.5rem, 3vw, 3rem);
  font-weight: 300;
  color: #94a3b8;
  margin-bottom: clamp(2rem, 5vh, 5rem);
}

.voting-cta {
  background: rgba(255, 255, 255, 0.05);
  padding: clamp(1rem, 1.5vw, 2rem);
  border-radius: 1.5rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  width: fit-content;
  max-width: 100%; /* Ensure it doesn't overflow */
  margin-bottom: 2rem;
}

.cta-content {
  display: flex;
  align-items: center;
  gap: 2rem;
}

.qr-code-container {
  background: white;
  padding: 0.5rem;
  border-radius: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-code {
  width: 180px;
  height: 180px;
  display: block;
}

.cta-text {
  font-size: clamp(1.5rem, 2.5vw, 2.5rem);
  font-weight: 600;
  color: #fbbf24;
  margin-bottom: 0.5rem;
}

.cta-subtext {
  font-size: clamp(1rem, 1.5vw, 1.5rem);
  color: #cbd5e1;
  margin-bottom: 1rem;
}

.stars-decoration {
  color: #fbbf24;
  font-size: clamp(1.5rem, 2.5vw, 2.5rem);
  letter-spacing: 0.5rem;
}

.countdown-timer {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.timer-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1rem 3rem;
  border-radius: 1rem;
  border: 6px solid transparent;
  background: 
    linear-gradient(#0f172a, #0f172a) padding-box,
    linear-gradient(135deg, #fbbf24, #f59e0b) border-box;
  box-shadow: 0 0 30px rgba(251, 191, 36, 0.4);
  animation: pulse 1s infinite;
}

.timer-number {
  font-size: clamp(3rem, 5vw, 5rem);
  font-weight: 800;
  color: #fbbf24;
  line-height: 1;
  text-shadow: 0 0 20px rgba(251, 191, 36, 0.5);
}

.timer-label {
  font-size: clamp(0.9rem, 1.4vw, 1.4rem);
  color: #fbbf24;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  font-weight: 600;
}

.countdown-ended {
  font-size: clamp(2rem, 3vw, 3rem);
  font-weight: 800;
  color: #ef4444;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.image-frame {
  position: relative;
  width: 100%;
  height: auto;
  max-height: 80vh; /* Limit height */
  aspect-ratio: 3/4;
  border-radius: 2rem;
  overflow: hidden;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
  border: 4px solid rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: center;
  align-items: center;
}

.candidate-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 10s ease;
}

.image-frame:hover .candidate-image {
  transform: scale(1.05);
}

/* Waiting Screen */
.waiting-screen {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: transparent;
  gap: 2rem;
}

.waiting-content {
  text-align: center;
  animation: fadeIn 1s ease-out;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  height: auto;
  max-height: none;
  gap: clamp(4rem, 8vw, 8rem); /* Increased gap */
}

.logo-container-centered {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 2rem;
}

.waiting-logo-centered {
  height: clamp(100px, 15vh, 200px);
  width: auto;
  margin-bottom: 1rem;
}

.logo-container-centered p {
  font-size: clamp(1.5rem, 2.5vw, 3rem);
  color: #94a3b8;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  font-weight: 600;
}

.waiting-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.waiting-logo {
  height: clamp(60px, 10vh, 120px);
  width: auto;
  margin-bottom: 1rem;
}

.logo-container p {
  font-size: clamp(1.2rem, 2vw, 2.5rem); /* Responsive font size */
  color: #94a3b8;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  margin-bottom: clamp(1rem, 4vh, 4rem); /* Responsive margin */
}

.loader-container {
  margin-bottom: clamp(1rem, 3vh, 3rem); /* Responsive margin */
  display: flex;
  justify-content: center;
}

.loader {
  width: clamp(50px, 8vw, 100px); /* Responsive size */
  height: clamp(50px, 8vw, 100px); /* Responsive size */
  border: 6px solid rgba(255, 255, 255, 0.1);
  border-left-color: #ec4899;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.waiting-text {
  font-size: clamp(1rem, 1.8vw, 1.8rem); /* Responsive font size */
  color: #cbd5e1;
  animation: pulse 2s infinite;
  margin-bottom: clamp(1rem, 2vh, 2rem); /* Responsive margin */
}

.waiting-qr {

  background: rgba(255, 255, 255, 0.05);
  padding: clamp(1rem, 1.5vh, 1.5rem); /* Responsive padding */
  border-radius: 1rem;
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.waiting-qr p {
  color: #cbd5e1;
  margin-bottom: 0.5rem;
  font-size: clamp(0.9rem, 1.2vw, 1.2rem); /* Responsive font size */
}

.qr-code-waiting {
  width: clamp(250px, 30vh, 400px); /* Increased size */
  height: clamp(250px, 30vh, 400px); /* Increased size */
  border-radius: 0.5rem;
  background: white;
  padding: 0.5rem;
  object-fit: contain;
}

/* Animations */
@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.5; }
  100% { opacity: 1; }
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes slideInLeft {
  from { opacity: 0; transform: translateX(-50px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes slideInRight {
  from { opacity: 0; transform: translateX(50px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Responsive adjustments for smaller screens if needed, 
   though this is targeted for TV */
@media (max-width: 1024px) and (orientation: landscape) {
  .main-content {
    flex-direction: row;
    gap: 1rem;
  }
  
  .name {
    font-size: clamp(2.5rem, 5vw, 4rem);
  }
  
  .right-panel {
    width: 40%;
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
  background: transparent;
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
  padding: 2rem;
  box-sizing: border-box;
  animation: popIn 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.winner-logo {
  height: clamp(6rem, 12vh, 12rem);
  width: auto;
  margin-bottom: 2vh;
  animation: float 3s ease-in-out infinite;
  filter: drop-shadow(0 0 20px rgba(251, 191, 36, 0.5));
}

.winner-title {
  font-size: clamp(2.5rem, 5vh, 5rem);
  font-weight: 900;
  color: #fbbf24;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  margin-bottom: 3vh;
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
  gap: 2vh;
  width: 100%;
  max-width: 1200px;
}

.winner-image-wrapper {
  width: clamp(200px, 25vh, 400px);
  height: clamp(200px, 25vh, 400px);
  border-radius: 50%;
  overflow: hidden;
  border: 6px solid #fbbf24;
  box-shadow: 0 0 60px rgba(251, 191, 36, 0.6);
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
  gap: 1vh;
  text-align: center;
}

.winner-name {
  font-size: clamp(3rem, 6vh, 6rem);
  font-weight: 900;
  color: white;
  line-height: 1.1;
  text-shadow: 0 4px 10px rgba(0,0,0,0.5);
}

.winner-talent {
  font-size: clamp(1.5rem, 3vh, 3rem);
  color: #fbbf24;
  margin-bottom: 2vh;
  font-weight: 300;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.winner-stats {
  display: flex;
  gap: 4rem;
  margin-top: 1vh;
}

.stat-box {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-value {
  font-size: clamp(2rem, 4vh, 4rem);
  font-weight: 800;
  color: white;
  text-shadow: 0 2px 10px rgba(0,0,0,0.5);
}

.stat-label {
  font-size: clamp(0.8rem, 1.5vh, 1.5rem);
  color: #cbd5e1;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  margin-top: 0.5rem;
}

/* Ranking List Styles */
.ranking-list {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  width: 100%;
  max-width: 900px;
  max-height: 60vh;
  overflow-y: auto;
  padding: 0.5rem;
}

.ranking-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.5rem;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 1rem;
  border: 2px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
  position: relative;
}

.ranking-item.first-place {
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.2), rgba(251, 191, 36, 0.05));
  border-color: #fbbf24;
  box-shadow: 0 0 30px rgba(251, 191, 36, 0.3);
}

.ranking-item.tied {
  border-color: #ef4444;
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(239, 68, 68, 0.05));
  animation: pulse 2s infinite;
}

.position {
  font-size: clamp(1.5rem, 3vh, 2.5rem);
  font-weight: 800;
  color: #fbbf24;
  min-width: 3rem;
  text-align: center;
}

.ranking-item.first-place .position {
  font-size: clamp(2rem, 4vh, 3rem);
  text-shadow: 0 0 20px rgba(251, 191, 36, 0.5);
}

.ranking-image-wrapper {
  width: clamp(50px, 8vh, 80px);
  height: clamp(50px, 8vh, 80px);
  border-radius: 50%;
  overflow: hidden;
  border: 3px solid rgba(255, 255, 255, 0.3);
  flex-shrink: 0;
}

.ranking-item.first-place .ranking-image-wrapper {
  width: clamp(60px, 10vh, 100px);
  height: clamp(60px, 10vh, 100px);
  border-color: #fbbf24;
  box-shadow: 0 0 20px rgba(251, 191, 36, 0.4);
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
  font-size: clamp(1rem, 2vh, 1.5rem);
  font-weight: 700;
  color: white;
  margin-bottom: 0.25rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ranking-item.first-place .ranking-name {
  font-size: clamp(1.2rem, 2.5vh, 2rem);
  color: #fbbf24;
}

.ranking-talent {
  font-size: clamp(0.8rem, 1.5vh, 1rem);
  color: #94a3b8;
  margin: 0;
}

.ranking-stats {
  display: flex;
  gap: 1.5rem;
}

.stat-mini {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-mini-value {
  font-size: clamp(1rem, 2vh, 1.5rem);
  font-weight: 800;
  color: white;
}

.stat-mini-label {
  font-size: clamp(0.6rem, 1vh, 0.8rem);
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.tie-badge {
  position: absolute;
  right: 1rem;
  top: 50%;
  transform: translateY(-50%);
  background: #ef4444;
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 0.5rem;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  animation: pulse 1.5s infinite;
}

@keyframes popIn {
  0% { transform: scale(0.5); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

@keyframes float {
  0% { transform: translateY(0); }
  50% { transform: translateY(-20px); }
  100% { transform: translateY(0); }
}
</style>
