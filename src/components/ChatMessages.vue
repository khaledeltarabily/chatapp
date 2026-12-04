<template>
  <div ref="container" class="chat-messages" role="log" aria-live="polite">
    <transition-group tag="div" name="msg" class="stream">
      <div v-for="row in rows" :key="row.key" class="row-wrap">
        <div v-if="row.type === 'day'" class="day-divider">
          <span>{{ row.label }}</span>
        </div>

        <div v-else-if="row.message.system" class="system-message">
          <span>{{ row.message.text }} · {{ formatTime(row.message.sentAt) }}</span>
        </div>

        <div
          v-else
          class="message-item"
          :class="[
            row.mine ? 'outgoing' : 'incoming',
            { first: row.first, last: row.last }
          ]"
        >
          <span class="avatar-slot">
            <user-avatar
              v-if="!row.mine && row.last"
              class="avatar"
              :name="row.message.from"
              :size="34"
            />
          </span>
          <div class="bubble-column">
            <div v-if="showNames && !row.mine && row.first" class="sender" :style="{ color: nameColor(row.message.from) }">
              {{ row.message.from }}
            </div>
            <div class="bubble">
              <span class="text">{{ row.message.text }}</span>
              <time class="time" :datetime="row.message.sentAt">
                {{ formatTime(row.message.sentAt) }}
                <svg v-if="row.mine" class="tick" viewBox="0 0 16 11" width="14" height="10" aria-hidden="true">
                  <path d="M1 5.5 4.5 9 11 2M6 9l.5.5L15 1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </time>
            </div>
          </div>
        </div>
      </div>
    </transition-group>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import UserAvatar from './UserAvatar.vue'
import { chat } from '../chat.js'

const GROUP_GAP_MS = 5 * 60 * 1000

const props = defineProps({
  messages: { type: Array, default: () => [] },
  showNames: { type: Boolean, default: false }
})

const container = ref(null)
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
const formatTime = iso => timeFormat.format(new Date(iso))

function dayLabel (date) {
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return dayFormat.format(date)
}

// Same hue as the sender's avatar.
function nameColor (name) {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)) | 0
  return `hsl(${Math.abs(hash) % 360} 60% 40%)`
}

/** Consecutive messages from one sender form a group: one avatar, one name, joined corners. */
function sameGroup (a, b) {
  return a && b && !a.system && !b.system && a.from === b.from &&
    Math.abs(new Date(b.sentAt) - new Date(a.sentAt)) < GROUP_GAP_MS &&
    new Date(a.sentAt).toDateString() === new Date(b.sentAt).toDateString()
}

const rows = computed(() => {
  const out = []
  let lastDay = null
  props.messages.forEach((message, i) => {
    const date = new Date(message.sentAt)
    const day = date.toDateString()
    if (day !== lastDay) {
      out.push({ type: 'day', key: `day-${day}`, label: dayLabel(date) })
      lastDay = day
    }
    const prev = props.messages[i - 1]
    const next = props.messages[i + 1]
    out.push({
      type: 'message',
      key: message.id,
      message,
      mine: message.from === chat.me,
      first: !sameGroup(prev, message),
      last: !sameGroup(message, next)
    })
  })
  return out
})

function isNearBottom () {
  const el = container.value
  return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 120
}

function scrollToBottom (smooth = false) {
  const el = container.value
  if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
}

onMounted(() => scrollToBottom())

// Follow new messages, unless the reader scrolled up to read older ones
// (your own messages always scroll into view).
watch(() => props.messages.length, async () => {
  const last = props.messages.at(-1)
  const follow = isNearBottom() || last?.from === chat.me
  await nextTick()
  if (follow) scrollToBottom(true)
})
watch(() => props.messages, () => nextTick(() => scrollToBottom()))
</script>

<style scoped>
.chat-messages {
  overflow-y: auto;
  flex: 1;
  padding: 16px 14px 6px;
  scrollbar-width: thin;
  animation: fade-in 0.35s var(--ease-out);
}

.stream {
  display: flex;
  flex-direction: column;
}

/* Day divider */
.day-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 10px 0 14px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #8A94A6;
}

.day-divider::before,
.day-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(138, 148, 166, 0.35), transparent);
}

.system-message {
  display: flex;
  justify-content: center;
  margin: 6px 0 12px;
}

.system-message span {
  font-size: 12px;
  color: #5D6780;
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(189, 204, 215, 0.5);
  padding: 4px 12px;
  border-radius: 999px;
}

/* Message rows */
.message-item {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin-top: 2px;
}

.message-item.first {
  margin-top: 10px;
}

.message-item.outgoing {
  flex-direction: row-reverse;
}

.avatar-slot {
  width: 34px;
  flex-shrink: 0;
  display: flex;
}

.message-item.outgoing .avatar-slot {
  display: none;
}

.avatar {
  animation: avatar-in 0.4s var(--ease-spring);
}

.bubble-column {
  display: flex;
  flex-direction: column;
  max-width: min(72%, 460px);
  min-width: 0;
}

.message-item.outgoing .bubble-column {
  align-items: flex-end;
}

.sender {
  font-size: 12px;
  font-weight: 600;
  margin: 0 0 3px 12px;
}

.bubble {
  --r: 20px;
  --r-tight: 6px;
  position: relative;
  padding: 9px 14px 7px;
  font-size: 14.5px;
  line-height: 1.45;
  border-radius: var(--r);
  transition: transform 0.25s var(--ease-out), box-shadow 0.25s var(--ease-out);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  column-gap: 10px;
}

.bubble:hover {
  transform: translateY(-1px);
}

.message-item.incoming .bubble {
  background: #fff;
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(45, 49, 63, 0.06), 0 4px 14px -6px rgba(45, 49, 63, 0.14);
}

.message-item.incoming .bubble:hover {
  box-shadow: 0 1px 2px rgba(45, 49, 63, 0.06), 0 10px 22px -8px rgba(45, 49, 63, 0.22);
}

.message-item.outgoing .bubble {
  background: var(--brand-gradient);
  color: #fff;
  box-shadow: 0 6px 18px -8px rgba(79, 70, 229, 0.65);
}

.message-item.outgoing .bubble:hover {
  box-shadow: 0 12px 26px -10px rgba(79, 70, 229, 0.8);
}

/* Joined corners within a group */
.message-item.incoming:not(.first) .bubble { border-top-left-radius: var(--r-tight); }
.message-item.incoming .bubble { border-bottom-left-radius: var(--r-tight); }
.message-item.outgoing:not(.first) .bubble { border-top-right-radius: var(--r-tight); }
.message-item.outgoing .bubble { border-bottom-right-radius: var(--r-tight); }

.text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  flex: 1 1 auto;
}

.time {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 10.5px;
  opacity: 0.55;
  white-space: nowrap;
  transform: translateY(2px);
}

.message-item.outgoing .time {
  opacity: 0.8;
}

.tick {
  display: block;
}

/* New-message animation: bubbles spring out of their sender's corner */
.msg-enter-active {
  transition: opacity 0.35s var(--ease-out);
}

.msg-enter-active .bubble,
.msg-enter-active .sender {
  transition: transform 0.5s var(--ease-spring);
}

.msg-enter-from {
  opacity: 0;
}

.msg-enter-from .incoming .bubble {
  transform: translate(-14px, 10px) scale(0.6);
  transform-origin: bottom left;
}

.msg-enter-from .outgoing .bubble {
  transform: translate(14px, 10px) scale(0.6);
  transform-origin: bottom right;
}

.msg-enter-from .sender {
  transform: translateY(6px);
}

.msg-enter-from .system-message,
.msg-enter-from .day-divider {
  transform: scale(0.9);
}

.msg-enter-active .system-message,
.msg-enter-active .day-divider {
  transition: transform 0.4s var(--ease-spring);
}

.msg-move {
  transition: transform 0.3s var(--ease-out);
}

@keyframes fade-in {
  from { opacity: 0; transform: translateY(8px); }
}

@keyframes avatar-in {
  from { transform: scale(0.4); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .chat-messages,
  .avatar {
    animation: none;
  }
  .msg-enter-active,
  .msg-enter-active .bubble,
  .msg-enter-active .sender,
  .msg-move,
  .bubble {
    transition: none;
  }
}

@media (max-width: 635px) {
  .chat-messages {
    padding: 12px 8px 4px;
  }
  .avatar-slot {
    width: 28px;
  }
  .avatar-slot :deep(.avatar) {
    width: 28px !important;
    height: 28px !important;
    font-size: 11px !important;
  }
  .bubble-column {
    max-width: 82%;
  }
}
</style>
