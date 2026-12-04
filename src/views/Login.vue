<template>
  <div class="login-page">
    <div class="login-container">
      <div class="main">
        <h1 class="title">Welcome to Chat</h1>
        <p class="description">
          Pick a username to join the room, or come in as a guest.
          Everyone online shows up in the sidebar, and you can message
          the whole room or one person.
        </p>
        <form class="login-form" @submit.prevent="join(username)">
          <label class="label" for="username">Username</label>
          <div class="input-group">
            <input
              id="username"
              v-model="username"
              class="username-input"
              :disabled="joining"
              type="text"
              maxlength="24"
              autocomplete="nickname"
              autofocus
            >
            <svg style="width:24px;height:24px" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#BDCCD7"
                d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z"
              />
            </svg>
          </div>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <button class="login-button" :disabled="joining || !username.trim()">
            {{ joining ? 'Joining…' : 'Join' }}
          </button>
          <button
            type="button"
            class="guest-button"
            :disabled="joining"
            @click="join(null)"
          >
            Join as a guest
          </button>
        </form>
      </div>
      <img class="illustration" src="../assets/login-illustration.svg" alt="">
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { connect, savedUsername } from '../chat.js'

const router = useRouter()
const username = ref(savedUsername() ?? '')
const joining = ref(false)
const error = ref('')

async function join (name) {
  joining.value = true
  error.value = ''
  try {
    await connect(name === null ? null : name.trim())
    router.push({ name: 'chat' })
  } catch (e) {
    error.value = e.message === 'xhr poll error' || e.message === 'websocket error'
      ? 'Could not reach the chat server. Is it running?'
      : e.message
  } finally {
    joining.value = false
  }
}
</script>

<style scoped>
.login-page {
  background: url('../assets/login-background.svg') no-repeat center center / cover;
  min-height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px 0;
}

.login-container {
  background: var(--surface);
  max-width: 700px;
  width: calc(100% - 20px);
  padding: 60px 50px;
  border-radius: 6px;
  box-shadow: 0 2px 38px rgba(45, 49, 63, 0.4);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 30px;
}

.main {
  flex: 1;
}

.title {
  font-family: var(--display-font);
  font-weight: normal;
  font-size: 26px;
  line-height: 35px;
  margin-top: 0;
}

.description {
  color: #444;
  line-height: 1.5;
  margin-bottom: 36px;
}

.label {
  font-weight: bold;
  font-size: 13px;
  color: var(--muted);
}

.input-group {
  border-bottom: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 3px 0;
}

.input-group:focus-within {
  border-bottom-color: var(--brand);
}

.username-input {
  font: inherit;
  font-size: 15px;
  color: var(--ink);
  border: none;
  flex: 1;
  outline: none;
  padding: 6px 0;
  background: transparent;
}

.username-input:disabled {
  color: #888;
}

.error {
  color: #C62D4A;
  font-size: 13px;
  margin: 10px 0 0;
}

.login-button,
.guest-button {
  font-weight: bold;
  font-size: 13px;
  text-transform: uppercase;
  border-radius: 4px;
  width: 100%;
  padding: 12px;
  cursor: pointer;
}

.login-button {
  color: #fff;
  background: var(--brand);
  box-shadow: 0 5px 13px rgba(27, 71, 219, 0.3);
  border: none;
  margin-top: 40px;
}

.login-button:hover:not(:disabled) {
  background: var(--brand-hover);
}

.login-button:disabled {
  background: var(--brand-disabled);
  box-shadow: none;
  cursor: default;
}

.guest-button {
  color: var(--brand);
  background: transparent;
  border: 1px solid var(--brand);
  margin-top: 12px;
}

.guest-button:hover:not(:disabled) {
  background: var(--brand-tint);
}

.illustration {
  max-width: 45%;
}

@media (max-width: 605px) {
  .login-container {
    padding: 40px 24px;
  }
  .illustration {
    display: none;
  }
}
</style>
