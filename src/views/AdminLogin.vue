<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const password = ref('')
const error = ref('')

async function login() {
  try {
    const response = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: password.value })
    })
    
    if (response.ok) {
      localStorage.setItem('admin_token', 'true')
      router.push('/admin/dashboard')
    } else {
      error.value = 'Senha incorreta'
    }
  } catch (e) {
    error.value = 'Erro ao conectar'
  }
}
</script>

<template>
  <div class="login-container">
    <div class="card">
      <h1>Admin Login</h1>
      <form @submit.prevent="login">
        <input v-model="password" type="password" placeholder="Senha" required />
        <p v-if="error" class="error">{{ error }}</p>
        <button type="submit">Entrar</button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 60vh;
}

.card {
  background: var(--surface);
  padding: 2rem;
  border-radius: 1rem;
  border: 1px solid var(--border);
  width: 100%;
  max-width: 400px;
  text-align: center;
}

h1 {
  margin-bottom: 1.5rem;
}

input {
  width: 100%;
  padding: 0.75rem;
  margin-bottom: 1rem;
  background: var(--background);
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  color: var(--text-main);
}

button {
  width: 100%;
  padding: 0.75rem;
  background: var(--primary);
  color: white;
  border-radius: 0.5rem;
  font-weight: 600;
}

.error {
  color: var(--secondary);
  margin-bottom: 1rem;
}
</style>
