<template>
  <section class="chat-main" :aria-label="`Chat with ${conversation.name}`">
    <div class="header">
      <span class="header-name">{{ conversation.isRoom ? '# ' : '' }}{{ conversation.name }}</span>
      <span v-if="!conversation.isRoom" class="presence">
        {{ conversation.online ? 'online' : 'offline' }}
      </span>
      <span v-else class="presence">{{ onlineCount }} online</span>
    </div>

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
      :messages="messages"
      :show-names="conversation.isRoom"
    />

    <div class="typing" aria-live="polite">
      <template v-if="typingText">
        <span>{{ typingText }}</span>
        <span class="dots" aria-hidden="true"><i /><i /><i /></span>
      </template>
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
      <button v-else class="send-button" :disabled="!text.trim()">Send</button>
    </form>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import ChatMessages from './ChatMessages.vue'
import LoadingSpinner from './LoadingSpinner.vue'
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
  border-left: 1px solid var(--line);
  background: var(--canvas);
  border-radius: 0 6px 6px 0;
  display: flex;
  flex-direction: column;
}

.header {
  background: var(--surface);
  font-size: 15px;
  padding: 20px 25px;
  border-bottom: 1px solid var(--line);
  border-radius: 0 6px 0 0;
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.header-name {
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.presence {
  font-size: 12px;
  color: #888;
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
  height: 24px;
  padding: 0 20px;
  font-size: 12px;
  font-style: italic;
  color: #666;
  display: flex;
  align-items: center;
  gap: 6px;
}

.dots {
  display: inline-flex;
  gap: 3px;
}

.dots i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #999;
  animation: bounce 1.2s infinite ease-in-out;
}

.dots i:nth-child(2) { animation-delay: 0.15s; }
.dots i:nth-child(3) { animation-delay: 0.3s; }

@keyframes bounce {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
  30% { transform: translateY(-4px); opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .dots i { animation: none; }
}

.chat-input-form {
  background: #fff;
  display: flex;
  align-items: center;
  box-shadow: 0 -1px 0 rgba(189, 204, 215, 0.55);
  border-radius: 0 0 6px 0;
}

.chat-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  outline: none;
  font: inherit;
  font-size: 16px;
  color: #333;
  padding: 20px;
}

.chat-input::placeholder {
  color: var(--offline);
}

.send-button {
  margin-right: 12px;
  background: var(--brand);
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 9px 16px;
  font-weight: bold;
  font-size: 13px;
  cursor: pointer;
}

.send-button:hover:not(:disabled) {
  background: var(--brand-hover);
}

.send-button:disabled {
  background: var(--brand-disabled);
  cursor: default;
}

.sending-message-spinner {
  padding: 0 24px;
}

.error {
  margin: 0;
  padding: 6px 20px;
  font-size: 13px;
  color: #C62D4A;
  background: #fff;
}
</style>
