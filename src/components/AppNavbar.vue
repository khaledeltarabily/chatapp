<template>
  <header class="navbar">
    <div class="left">
      <img class="logo" src="../assets/logo.svg" alt="">
      <span class="title">Chat</span>
    </div>
    <div class="right">
      <span class="welcome-message">
        Welcome <strong class="user-name">{{ chat.me }}</strong>
      </span>
      <user-avatar :name="chat.me" :size="30" />
      <button class="logout" type="button" @click="leave">Log out</button>
    </div>
  </header>
</template>

<script setup>
import { useRouter } from 'vue-router'
import UserAvatar from './UserAvatar.vue'
import { chat, logout } from '../chat.js'

const router = useRouter()

function leave () {
  logout()
  router.push({ name: 'login' })
}
</script>

<style scoped>
.navbar {
  height: 50px;
  background: var(--surface);
  padding: 0 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.left, .right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.title {
  font-family: var(--display-font);
  font-size: 22px;
  line-height: 30px;
}

.user-name {
  font-weight: 500;
}

.logout {
  background: none;
  border: 1px solid var(--line);
  border-radius: 4px;
  padding: 5px 10px;
  font-size: 13px;
  color: var(--ink);
  cursor: pointer;
}

.logout:hover {
  border-color: var(--brand);
  color: var(--brand);
}

@media (max-width: 480px) {
  .welcome-message {
    display: none;
  }
}
</style>
