<template>
  <section class="chat-main" :aria-label="`Chat with ${conversation.name}`">
    <transition name="header-swap" mode="out-in">
      <div :key="conversation.id" class="header">
        <span class="header-avatar" :class="{ online: conversation.online && !conversation.isRoom }">
          <user-avatar :name="conversation.name" :is-room="conversation.isRoom" :size="40" />
        </span>
        <span class="header-text">
          <span class="header-name">{{ conversation.isRoom ? '# ' : '' }}{{ conversation.name }}</span>
          <span class="presence" :class="{ live: conversation.isRoom || conversation.online }">
            <template v-if="conversation.isRoom">{{ onlineCount }} online</template>
            <template v-else>{{ conversation.online ? 'Active now' : 'Offline' }}</template>
          </span>
        </span>
      </div>
    </transition>

    <div v-if="!loaded" class="loading-messages">
      <loading-spinner />
      <span class="loading-title">Loading messages…</span>
    </div>
    <div v-else-if="messages.length === 0" class="empty-state">
      <img class="empty-state-image" src="../assets/empty-state.svg" alt="">
      <h2 class="empty-state-title">No messages yet</h2>
      <span class="empty-state-description">Send the first one below.</span>
    </div>
    <chat-messages
      v-else
      :key="conversation.id"
      :messages="messages"
      :show-names="conversation.isRoom"
    />

    <div class="typing" aria-live="polite">
      <transition name="typing-pop">
        <span v-if="typingText" class="typing-bubble">
          <span class="dots" aria-hidden="true"><i /><i /><i /></span>
          <span>{{ typingText }}</span>
        </span>
      </transition>
    </div>

    <form class="chat-input-form" @submit.prevent="send">
      <input
        ref="input"
        v-model="text"
        class="chat-input"
        type="text"
        maxlength="1000"
        :placeholder="`Message ${conversation.isRoom ? '#' : ''}${conversation.name}`"
        :disabled="sending"
        @input="onInput"
        @blur="stopTyping"
      >
      <loading-spinner v-if="sending" class="sending-message-spinner" :size="20" />
      <button v-else class="send-button" :disabled="!text.trim()" aria-label="Send">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M3.4 20.4 21 12 3.4 3.6l-.01 6.53L15 12 3.39 13.87z" fill="currentColor" />
        </svg>
      </button>
    </form>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import ChatMessages from './ChatMessages.vue'
import LoadingSpinner from './LoadingSpinner.vue'
import UserAvatar from './UserAvatar.vue'
import { chat, sendMessage, setTyping } from '../chat.js'

const TYPING_IDLE_MS = 1500

const props = defineProps({
  conversation: { type: Object, required: true }
})

const text = ref('')
const sending = ref(false)
const error = ref('')
const input = ref(null)
let typingTimer = null

const messages = computed(() => chat.messages[props.conversation.id] ?? [])
const loaded = computed(() => Boolean(chat.loaded[props.conversation.id]))
const onlineCount = computed(() => Object.values(chat.users).filter(u => u.online).length)

const typingText = computed(() => {
  const names = Object.keys(chat.typing[props.conversation.id] ?? {})
  if (names.length === 0) return ''
  if (names.length === 1) return `${names[0]} is typing`
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing`
  return 'Several people are typing'
})

watch(() => props.conversation.id, () => {
  stopTyping()
  text.value = ''
  error.value = ''
  nextTick(() => input.value?.focus())
})

function onInput () {
  clearTimeout(typingTimer)
  if (!text.value.trim()) return stopTyping()
  setTyping(true)
  typingTimer = setTimeout(stopTyping, TYPING_IDLE_MS)
}

function stopTyping () {
  clearTimeout(typingTimer)
  setTyping(false)
}

async function send () {
  const body = text.value.trim()
  if (!body) return
  stopTyping()
  sending.value = true
  error.value = ''
  try {
    await sendMessage(body)
    text.value = ''
  } catch (e) {
    error.value = e.message === 'operation has timed out'
      ? 'Message not sent: the server did not answer.'
      : e.message
  } finally {
    sending.value = false
    nextTick(() => input.value?.focus())
  }
}
</script>

<style scoped>
.chat-main {
  flex: 1;
  min-width: 0;
  background:
    radial-gradient(circle at 15% 10%, rgba(123, 77, 255, 0.07), transparent 40%),
    radial-gradient(circle at 90% 85%, rgba(27, 71, 219, 0.08), transparent 45%),
    var(--canvas);
  border-left: 1px solid rgba(189, 204, 215, 0.45);
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.header {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(12px);
  padding: 14px 22px;
  border-bottom: 1px solid rgba(189, 204, 215, 0.45);
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-avatar {
  position: relative;
  display: flex;
}

.header-avatar.online::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: 0;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--online);
  border: 2px solid #fff;
}

.header-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.header-name {
  font-size: 16px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.presence {
  font-size: 12px;
  color: #8A94A6;
}

.presence.live {
  color: #0E8A47;
}

.header-swap-enter-active,
.header-swap-leave-active {
  transition: opacity 0.18s, transform 0.25s var(--ease-out);
}

.header-swap-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}

.header-swap-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

.empty-state,
.loading-messages {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  padding: 20px;
}

.empty-state-image {
  max-width: 200px;
  max-height: 40%;
}

.empty-state-title {
  font-family: var(--display-font);
  font-weight: normal;
  font-size: 26px;
  color: var(--brand);
  margin: 15px 0 8px;
}

.empty-state-description {
  font-size: 16px;
  opacity: 0.8;
}

.loading-title {
  margin-top: 20px;
  font-size: 18px;
}

.typing {
  height: 34px;
  padding: 0 18px;
  display: flex;
  align-items: center;
}

.typing-bubble {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px;
  border-radius: 999px;
  background: #fff;
  box-shadow: 0 4px 14px -6px rgba(45, 49, 63, 0.2);
  font-size: 12px;
  color: #5D6780;
  transform-origin: left center;
}

.dots {
  display: inline-flex;
  gap: 3px;
}

.dots i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--brand-gradient);
  animation: bounce 1.2s infinite ease-in-out;
}

.dots i:nth-child(2) { animation-delay: 0.15s; }
.dots i:nth-child(3) { animation-delay: 0.3s; }

@keyframes bounce {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.45; }
  30% { transform: translateY(-4px); opacity: 1; }
}

.typing-pop-enter-active {
  transition: opacity 0.25s, transform 0.4s var(--ease-spring);
}

.typing-pop-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}

.typing-pop-enter-from,
.typing-pop-leave-to {
  opacity: 0;
  transform: scale(0.7);
}

@media (prefers-reduced-motion: reduce) {
  .dots i { animation: none; }
  .header-swap-enter-active,
  .header-swap-leave-active,
  .typing-pop-enter-active,
  .typing-pop-leave-active { transition: none; }
}

.chat-input-form {
  margin: 0 16px 16px;
  background: #fff;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 6px 6px 4px;
  border-radius: 18px;
  box-shadow: 0 0 0 1px rgba(189, 204, 215, 0.6), 0 10px 30px -14px rgba(45, 49, 63, 0.3);
  transition: box-shadow 0.25s var(--ease-out);
}

.chat-input-form:focus-within {
  box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.55), 0 12px 32px -14px rgba(79, 70, 229, 0.45);
}

.chat-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  outline: none;
  font: inherit;
  font-size: 15px;
  color: var(--ink);
  padding: 10px 14px;
}

.chat-input::placeholder {
  color: #A3ABBC;
}

.send-button {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: var(--brand-gradient);
  color: #fff;
  border: none;
  border-radius: 14px;
  cursor: pointer;
  box-shadow: var(--brand-glow);
  transition: transform 0.3s var(--ease-spring), opacity 0.2s, filter 0.2s;
}

.send-button:hover:not(:disabled) {
  transform: translateY(-1px) rotate(-12deg) scale(1.05);
  filter: brightness(1.08);
}

.send-button:active:not(:disabled) {
  transform: scale(0.92);
}

.send-button:disabled {
  opacity: 0.35;
  box-shadow: none;
  cursor: default;
  transform: scale(0.92);
}

.sending-message-spinner {
  padding: 0 11px;
}

.error {
  margin: -8px 16px 12px;
  padding: 6px 12px;
  font-size: 13px;
  color: #C62D4A;
  background: #FDECEF;
  border-radius: 10px;
}
</style>
