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

function submit() {
  if (!form.value.name || !form.value.talent) return
  
  store.addCandidate(form.value)
  router.push('/')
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
          <input v-model="form.name" type="text" placeholder="ex: O Incrível Alex" required />
        </div>

        <div class="form-group">
          <label>Seu Talento</label>
          <input v-model="form.talent" type="text" placeholder="ex: Malabarismo, Canto, Mágica" required />
        </div>

        <div class="form-group">
          <label>URL da Foto (Opcional)</label>
          <input v-model="form.photo" type="url" placeholder="https://..." />
        </div>

        <button type="submit" class="submit-btn">Inscrever Candidato</button>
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

input {
  width: 100%;
  padding: 0.75rem;
  background: var(--background);
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  color: var(--text-main);
  font-size: 1rem;
  transition: border-color 0.2s;
}

input:focus {
  outline: none;
  border-color: var(--primary);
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

.submit-btn:hover {
  background: var(--primary-hover);
}
</style>
