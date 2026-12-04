<template>
  <div ref="container" class="chat-messages" role="log" aria-live="polite">
    <template v-for="message in messages" :key="message.id">
      <div v-if="message.system" class="system-message">
        {{ message.text }} · {{ formatTime(message.sentAt) }}
      </div>
      <div
        v-else
        class="message-item"
        :class="message.from === chat.me ? 'outgoing' : 'incoming'"
      >
        <user-avatar class="avatar" :name="message.from" :size="40" />
        <div class="message-content">
          <div v-if="showNames && message.from !== chat.me" class="sender">
            {{ message.from }}
          </div>
          <div class="text">{{ message.text }}</div>
          <time class="time" :datetime="message.sentAt">{{ formatTime(message.sentAt) }}</time>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import UserAvatar from './UserAvatar.vue'
import { chat } from '../chat.js'

const props = defineProps({
  messages: { type: Array, default: () => [] },
  showNames: { type: Boolean, default: false }
})

const container = ref(null)
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })
const formatTime = iso => timeFormat.format(new Date(iso))

function isNearBottom () {
  const el = container.value
  return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 120
}

function scrollToBottom () {
  const el = container.value
  if (el) el.scrollTop = el.scrollHeight
}

onMounted(scrollToBottom)

// Follow new messages, unless the reader scrolled up to read older ones
// (your own messages always scroll into view).
watch(() => props.messages.length, async () => {
  const last = props.messages.at(-1)
  const follow = isNearBottom() || last?.from === chat.me
  await nextTick()
  if (follow) scrollToBottom()
})
watch(() => props.messages, () => nextTick(scrollToBottom))
</script>

<style scoped>
.chat-messages {
  overflow-y: auto;
  flex: 1;
  padding: 20px 10px 4px;
}

.system-message {
  text-align: center;
  font-size: 12px;
  color: #888;
  margin: 4px 0 14px;
}

.message-item {
  display: flex;
  align-items: flex-end;
  margin-bottom: 15px;
}

.message-item.outgoing {
  flex-direction: row-reverse;
}

.avatar {
  margin: 0 10px;
}

.message-content {
  position: relative;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 1px 2px var(--line);
  padding: 8px 10px 6px;
  font-size: 14px;
  line-height: 21px;
  color: var(--ink);
  max-width: min(70%, 420px);
  min-width: 100px;
  margin-left: 10px;
}

.message-item.outgoing .message-content {
  margin-left: 0;
  margin-right: 10px;
  background: var(--brand);
  color: #fff;
}

.sender {
  font-size: 12px;
  font-weight: 500;
  color: var(--brand);
}

.text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.time {
  display: block;
  text-align: right;
  font-size: 11px;
  opacity: 0.6;
}

/* Speech-bubble tail */
.message-content::after {
  content: '';
  position: absolute;
  top: calc(100% - 20px);
  width: 0;
  height: 0;
  border: 12px solid transparent;
  margin-top: -12px;
  transform: skew(0, 30deg);
}

.message-item.incoming .message-content::after {
  left: 0;
  border-right-color: #fff;
  border-left: 0;
  margin-left: -10px;
}

.message-item.outgoing .message-content::after {
  right: 0;
  border-left-color: var(--brand);
  border-right: 0;
  margin-right: -11px;
}

@media (max-width: 635px) {
  .avatar,
  .message-content::after {
    display: none;
  }
  .message-content {
    max-width: 85%;
  }
}
</style>
