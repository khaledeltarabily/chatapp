<template>
  <nav class="chat-sidebar" aria-label="Conversations">
    <div class="header">
      <h2 class="title">Chats</h2>
      <span class="online-chip" :title="`${onlineCount} online`">
        <i class="chip-dot" aria-hidden="true" />{{ onlineCount }}<span class="chip-label">&nbsp;online</span>
      </span>
    </div>

    <label class="search">
      <svg class="search-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2" />
        <path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      </svg>
      <input v-model="query" type="search" placeholder="Search conversations" aria-label="Search conversations">
    </label>

    <div class="scroller">
      <div ref="inner" class="inner">
        <span
          class="active-pill"
          :class="{ visible: pill.visible }"
          :style="{ transform: `translateY(${pill.top}px)`, height: pill.height + 'px' }"
          aria-hidden="true"
        />
        <transition-group tag="ul" name="contact" class="contacts-list" appear>
          <li
            v-for="(c, i) in filtered"
            :key="c.id"
            :data-id="c.id"
            :style="{ '--i': i }"
          >
            <button
              type="button"
              class="contact-item"
              :class="{ active: c.id === activeId, online: c.online, room: c.isRoom, unread: c.unread }"
              :aria-current="c.id === activeId ? 'true' : undefined"
              :title="c.name"
              @click="$emit('select', c.id)"
            >
              <span class="avatar-wrapper">
                <user-avatar :name="c.name" :is-room="c.isRoom" :size="44" />
                <span v-if="!c.isRoom" class="status" aria-hidden="true" />
                <span v-if="c.unread" :key="c.unread" class="mini-badge" aria-hidden="true">
                  {{ c.unread > 9 ? '9+' : c.unread }}
                </span>
              </span>

              <span class="body">
                <span class="row">
                  <span class="name">{{ c.isRoom ? '# ' : '' }}{{ c.name }}</span>
                  <time v-if="c.lastMessage" class="when" :datetime="c.lastMessage.sentAt">
                    {{ formatWhen(c.lastMessage.sentAt) }}
                  </time>
                </span>
                <span class="row">
                  <span v-if="c.typing.length" class="preview typing">
                    <span class="typing-dots" aria-hidden="true"><i /><i /><i /></span>
                    {{ c.isRoom ? `${c.typing[0]} is typing` : 'typing' }}
                  </span>
                  <span v-else class="preview">{{ preview(c) }}</span>
                  <span
                    v-if="c.unread"
                    :key="c.unread"
                    class="badge"
                    :aria-label="`${c.unread} unread`"
                  >{{ c.unread > 99 ? '99+' : c.unread }}</span>
                </span>
              </span>
            </button>
          </li>
        </transition-group>

        <p v-if="filtered.length === 0" class="hint">No conversation matches “{{ query }}”.</p>
        <p v-else-if="conversations.length === 1" class="hint">
          Nobody else is here yet. Open another tab to chat with yourself.
        </p>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import UserAvatar from './UserAvatar.vue'
import { chat } from '../chat.js'

const props = defineProps({
  conversations: { type: Array, required: true },
  activeId: { type: String, default: null }
})
defineEmits(['select'])

const query = ref('')
const inner = ref(null)
const pill = reactive({ top: 0, height: 0, visible: false })

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return q ? props.conversations.filter(c => c.name.toLowerCase().includes(q)) : props.conversations
})

const onlineCount = computed(() => Object.values(chat.users).filter(u => u.online).length)

function preview (c) {
  const m = c.lastMessage
  if (!m) return c.isRoom ? 'Everyone hangs out here' : (c.online ? 'Active now' : 'Offline')
  if (m.system) return m.text
  if (m.from === chat.me) return `You: ${m.text}`
  return c.isRoom ? `${m.from}: ${m.text}` : m.text
}

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })
const dayFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
function formatWhen (iso) {
  const d = new Date(iso)
  return d.toDateString() === new Date().toDateString() ? timeFormat.format(d) : dayFormat.format(d)
}

// The highlight is one element that glides to whichever row is active.
function placePill () {
  const el = inner.value?.querySelector(`[data-id="${CSS.escape(props.activeId ?? '')}"]`)
  if (!el) {
    pill.visible = false
    return
  }
  pill.top = el.offsetTop
  pill.height = el.offsetHeight
  pill.visible = true
}

watch(() => [props.activeId, filtered.value.map(c => c.id).join()], () => nextTick(placePill))
let resizeObserver
onMounted(() => {
  nextTick(placePill)
  resizeObserver = new ResizeObserver(placePill)
  resizeObserver.observe(inner.value)
})
onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<style scoped>
.chat-sidebar {
  width: 300px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: linear-gradient(180deg, #FBFCFF 0%, #F3F5FD 100%);
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22px 20px 14px;
}

.title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
  background: var(--brand-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.online-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(27, 219, 114, 0.12);
  color: #0E8A47;
  font-size: 12px;
  font-weight: 500;
}

.chip-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--online);
  box-shadow: 0 0 0 0 rgba(27, 219, 114, 0.6);
  animation: ping 2s infinite;
}

.search {
  margin: 0 16px 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  height: 40px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(189, 204, 215, 0.6);
  color: #8A94A6;
  transition: box-shadow 0.25s var(--ease-out), color 0.25s;
}

.search:focus-within {
  box-shadow: 0 0 0 2px var(--brand), 0 6px 18px -8px rgba(27, 71, 219, 0.5);
  color: var(--brand);
}

.search input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font: inherit;
  font-size: 14px;
  color: var(--ink);
}

.scroller {
  flex: 1;
  overflow-y: auto;
  padding: 4px 10px 16px;
  scrollbar-width: thin;
}

.inner {
  position: relative;
}

.contacts-list {
  list-style: none;
  margin: 0;
  padding: 0;
  position: relative;
}

.contacts-list li {
  padding: 2px 0;
}

/* Gliding highlight behind the active row */
.active-pill {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  opacity: 0;
  transition:
    transform 0.45s var(--ease-spring),
    height 0.3s var(--ease-out),
    opacity 0.2s;
  pointer-events: none;
}

.active-pill::before {
  content: '';
  position: absolute;
  inset: 2px 0;
  border-radius: 16px;
  background: var(--brand-gradient);
  box-shadow: var(--brand-glow);
}

.active-pill.visible {
  opacity: 1;
}

.contact-item {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: none;
  border-radius: 16px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  color: var(--ink);
  transition: background 0.2s, transform 0.2s var(--ease-out);
}

.contact-item:not(.active):hover {
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 4px 14px -6px rgba(45, 49, 63, 0.18);
  transform: translateX(3px);
}

.contact-item:active {
  transform: scale(0.98);
}

.contact-item:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}

.avatar-wrapper {
  position: relative;
  display: flex;
  transition: transform 0.35s var(--ease-spring);
}

.contact-item.active .avatar-wrapper {
  transform: scale(1.06);
}

.contact-item.active .avatar-wrapper :deep(.avatar) {
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.85);
}

.status {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: var(--offline);
  border: 2.5px solid #F7F8FE;
  transition: background 0.3s;
}

.contact-item.online .status {
  background: var(--online);
}

.contact-item.online .status::after {
  content: '';
  position: absolute;
  inset: -2.5px;
  border-radius: 50%;
  border: 2px solid var(--online);
  animation: ripple 2.2s infinite var(--ease-out);
}

.body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.name {
  flex: 1;
  min-width: 0;
  font-size: 14.5px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.2s;
}

.when {
  font-size: 11px;
  color: #98A2B3;
  flex-shrink: 0;
  transition: color 0.2s;
}

.contact-item.unread .when {
  color: var(--brand);
  font-weight: 600;
}

.preview {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  color: #6B7489;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.2s;
}

.contact-item.unread .preview {
  color: var(--ink);
  font-weight: 500;
}

.preview.typing {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--brand);
  font-style: italic;
}

.typing-dots {
  display: inline-flex;
  gap: 3px;
}

.typing-dots i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
  animation: bounce 1.2s infinite ease-in-out;
}

.typing-dots i:nth-child(2) { animation-delay: 0.15s; }
.typing-dots i:nth-child(3) { animation-delay: 0.3s; }

.badge {
  flex-shrink: 0;
  min-width: 22px;
  height: 22px;
  padding: 0 7px;
  border-radius: 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--brand-gradient);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  box-shadow: 0 4px 10px -3px rgba(79, 70, 229, 0.7);
  animation: badge-pop 0.5s var(--ease-spring);
}

/* Active row: white text over the gradient pill */
.contact-item.active .name,
.contact-item.active .when,
.contact-item.active .preview,
.contact-item.active .preview.typing {
  color: #fff;
}

.contact-item.active .preview {
  opacity: 0.85;
}

.contact-item.active .badge {
  background: #fff;
  color: var(--brand);
}

.contact-item.active .status {
  border-color: #4F46E5;
}

.mini-badge {
  display: none;
  position: absolute;
  top: -4px;
  right: -6px;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 9px;
  border: 2px solid #F7F8FE;
  background: var(--brand-gradient);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  align-items: center;
  justify-content: center;
  animation: badge-pop 0.5s var(--ease-spring);
}

.hint {
  padding: 14px 12px;
  margin: 0;
  font-size: 13px;
  color: #8A94A6;
  line-height: 1.45;
  text-align: center;
}

/* List enter / leave / reorder */
.contact-enter-active {
  transition: opacity 0.45s var(--ease-out), transform 0.45s var(--ease-out);
  transition-delay: calc(var(--i, 0) * 45ms);
}

.contact-leave-active {
  transition: opacity 0.25s, transform 0.25s var(--ease-out);
  position: absolute;
  left: 0;
  right: 0;
}

.contact-enter-from {
  opacity: 0;
  transform: translateX(-18px);
}

.contact-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

.contact-move {
  transition: transform 0.45s var(--ease-spring);
}

@keyframes ping {
  0% { box-shadow: 0 0 0 0 rgba(27, 219, 114, 0.6); }
  80%, 100% { box-shadow: 0 0 0 7px rgba(27, 219, 114, 0); }
}

@keyframes ripple {
  0% { transform: scale(1); opacity: 0.7; }
  70%, 100% { transform: scale(1.9); opacity: 0; }
}

@keyframes bounce {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
  30% { transform: translateY(-3px); opacity: 1; }
}

@keyframes badge-pop {
  0% { transform: scale(0); }
  60% { transform: scale(1.25); }
  100% { transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .chip-dot,
  .status::after,
  .typing-dots i,
  .badge,
  .mini-badge {
    animation: none !important;
  }
  .active-pill,
  .contact-enter-active,
  .contact-leave-active,
  .contact-move {
    transition: none;
  }
}

@media (max-width: 635px) {
  .chat-sidebar {
    width: 76px;
  }
  .header {
    justify-content: center;
    padding: 18px 0 10px;
  }
  .title {
    font-size: 15px;
  }
  .online-chip,
  .search,
  .body,
  .hint {
    display: none;
  }
  .scroller {
    padding: 4px 8px 12px;
  }
  .contact-item {
    justify-content: center;
    padding: 8px 0;
  }
  .contact-item:not(.active):hover {
    transform: none;
  }
  .mini-badge {
    display: inline-flex;
  }
}
</style>
