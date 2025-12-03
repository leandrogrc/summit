<script setup>
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <header>
    <div class="wrapper">
      <nav>
        <RouterLink to="/" class="logo">Prodap Summit</RouterLink>
        <div class="links">
          <RouterLink to="/">Votar</RouterLink>
          <RouterLink to="/register">Participar</RouterLink>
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
  font-size: 1.5rem;
  font-weight: 800;
  background: linear-gradient(to right, var(--primary), var(--secondary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-decoration: none;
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
  .logo {
    font-size: 1.2rem;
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
