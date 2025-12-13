<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCandidateStore } from '../stores/candidates'

const router = useRouter()
const store = useCandidateStore()

const form = ref({
  name: '',
  talent: '',
  photo: ''
})

const previewUrl = ref(null)
const uploadProgress = ref(0)
const isSubmitting = ref(false)

const MAX_FILE_SIZE_KB = 200

async function compressImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = (event) => {
      const img = new Image()
      img.src = event.target.result
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height
        
        // Initial resize if too big (max 1920px width/height)
        const MAX_DIMENSION = 1920
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width > height) {
            height = Math.round((height * MAX_DIMENSION) / width)
            width = MAX_DIMENSION
          } else {
            width = Math.round((width * MAX_DIMENSION) / height)
            height = MAX_DIMENSION
          }
        }

        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        // Binary search for quality
        let min = 0
        let max = 1
        let quality = 0.7
        let result = canvas.toDataURL('image/jpeg', quality)
        
        // Simple iteration to find good quality
        // Try to get under 200KB (approx 270KB base64)
        const targetBase64Length = MAX_FILE_SIZE_KB * 1024 * 1.37 
        
        while (result.length > targetBase64Length && quality > 0.1) {
          quality -= 0.1
          result = canvas.toDataURL('image/jpeg', quality)
        }
        
        // If still too big, resize
        if (result.length > targetBase64Length) {
           const scale = Math.sqrt(targetBase64Length / result.length)
           canvas.width *= scale
           canvas.height *= scale
           ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
           result = canvas.toDataURL('image/jpeg', quality)
        }

        resolve(result)
      }
    }
  })
}

async function handleFileUpload(event) {
  const file = event.target.files[0]
  if (!file) return

  // Allowed types
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
  
  // Validate file type
  if (!allowedTypes.includes(file.type)) {
    alert('Formato não suportado. Por favor, use PNG, JPG, WEBP ou GIF.')
    event.target.value = '' // Clear input
    return
  }

  // Show loading state or preview immediately?
  // Let's compress first
  try {
    const compressedBase64 = await compressImage(file)
    form.value.photo = compressedBase64
    previewUrl.value = compressedBase64
  } catch (error) {
    console.error('Error compressing image:', error)
    alert('Erro ao processar imagem.')
  }
}

async function submit() {
  if (!form.value.name || !form.value.talent) return
  
  isSubmitting.value = true
  uploadProgress.value = 0

  const success = await store.addCandidate(form.value, (progress) => {
    uploadProgress.value = progress
  })
  
  isSubmitting.value = false

  if (success) {
    alert('Candidato cadastrado com sucesso!')
    // Clear form inputs
    form.value = { name: '', talent: '', photo: '' }
    previewUrl.value = null
    router.push('/register')
  }
}
</script>

<template>
  <div class="register">
    <div class="form-container">
      <h1>Participe do Prodap Summit</h1>
      <p>Mostre seu talento para toda a empresa.</p>

      <form @submit.prevent="submit">
        <div class="form-group">
          <label>Nome Artístico</label>
          <input v-model="form.name" type="text" placeholder="ex: O Incrível Alex" required :disabled="isSubmitting" />
        </div>

        <div class="form-group">
          <label>Seu Talento</label>
          <input v-model="form.talent" type="text" placeholder="ex: Malabarismo, Canto, Mágica" required :disabled="isSubmitting" />
        </div>

        <div class="form-group">
          <label>Foto do Candidato (Opcional)</label>
          <div class="file-upload-container" :class="{ disabled: isSubmitting }">
            <input 
              type="file" 
              accept="image/png, image/jpeg, image/webp, image/gif" 
              @change="handleFileUpload" 
              class="file-input"
              :disabled="isSubmitting"
            />
            <div v-if="previewUrl" class="image-preview" :style="{ backgroundImage: `url(${previewUrl})` }"></div>
            <div v-else class="upload-placeholder">
              <span>📷 Clique para enviar uma foto</span>
            </div>
          </div>
        </div>

        <div v-if="isSubmitting" class="progress-container">
          <div class="progress-bar" :style="{ width: `${uploadProgress}%` }"></div>
          <span class="progress-text">{{ uploadProgress }}%</span>
        </div>

        <button type="submit" class="submit-btn" :disabled="isSubmitting">
          {{ isSubmitting ? 'Enviando...' : 'Inscrever Candidato' }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.register {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 60vh;
}

.form-container {
  width: 100%;
  max-width: 480px;
  background: var(--surface);
  padding: 2rem;
  border-radius: 1rem;
  border: 1px solid var(--border);
}

h1 {
  font-size: 2rem;
  margin-bottom: 0.5rem;
  color: var(--text-main);
}

p {
  color: var(--text-secondary);
  margin-bottom: 2rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: var(--text-secondary);
}

input[type="text"] {
  width: 100%;
  padding: 0.75rem;
  background: var(--background);
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  color: var(--text-main);
  font-size: 1rem;
  transition: border-color 0.2s;
}

input[type="text"]:focus {
  outline: none;
  border-color: var(--primary);
}

input:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.file-upload-container {
  position: relative;
  width: 100%;
  height: 200px;
  border: 2px dashed var(--border);
  border-radius: 0.5rem;
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.2s;
}

.file-upload-container:hover {
  border-color: var(--primary);
}

.file-upload-container.disabled {
  opacity: 0.7;
  pointer-events: none;
}

.file-input {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  z-index: 2;
}

.image-preview {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
}

.upload-placeholder {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  color: var(--text-secondary);
  background: var(--background);
}

.progress-container {
  width: 100%;
  height: 20px;
  background: var(--background);
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 1rem;
  position: relative;
  border: 1px solid var(--border);
}

.progress-bar {
  height: 100%;
  background: var(--primary);
  transition: width 0.2s ease;
}

.progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 0.8rem;
  color: var(--text-main);
  font-weight: bold;
  text-shadow: 0 0 2px rgba(0,0,0,0.5);
}

.submit-btn {
  width: 100%;
  padding: 1rem;
  background: var(--primary);
  color: white;
  border-radius: 0.5rem;
  font-weight: 600;
  font-size: 1rem;
  transition: background 0.2s;
}

.submit-btn:hover:not(:disabled) {
  background: var(--primary-hover);
}

.submit-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
</style>
