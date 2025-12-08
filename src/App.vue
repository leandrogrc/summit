<script setup>
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { computed } from 'vue'

const route = useRoute()
const showHeader = computed(() => !['live', 'home'].includes(route.name))
</script>

<template>
  <header v-if="showHeader">
    <div class="wrapper">
      <nav>
        <RouterLink to="/" class="logo">
          <img src="/logo.png" alt="Prodap Summit" />
        </RouterLink>
        <div class="links">
          <RouterLink to="/">Votar</RouterLink>
          <RouterLink to="/register">Novo Participante</RouterLink>
        </div>
      </nav>
    </div>
  </header>

  <main>
    <RouterView />
  </main>
</template>

<style scoped>
header {
  background: var(--surface-card);
  padding: 1rem 0;
  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
  position: sticky;
  top: 0;
  z-index: 10;
}

.wrapper {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}

nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo {
  display: flex;
  align-items: center;
  text-decoration: none;
}

.logo img {
  height: 40px;
  width: auto;
}

.links {
  display: flex;
  gap: 1.5rem;
}

.links a {
  text-decoration: none;
  color: var(--text-secondary);
  font-weight: 500;
  transition: color 0.2s;
  padding: 0.5rem; /* Larger touch target */
}

@media (max-width: 480px) {
  .logo img {
    height: 32px;
  }
  
  .links {
    gap: 0.5rem;
  }
  
  .links a {
    font-size: 0.9rem;
  }
}

.links a:hover, .links a.router-link-active {
  color: var(--primary);
}

main {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1rem;
}
</style>
