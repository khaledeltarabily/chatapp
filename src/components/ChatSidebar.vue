<template>
  <nav class="chat-sidebar" aria-label="Conversations">
    <div class="header">Conversations</div>
    <ul class="contacts-list">
      <li v-for="c in conversations" :key="c.id">
        <button
          type="button"
          class="contact-item"
          :class="{ active: c.id === activeId, online: c.online, room: c.isRoom }"
          :aria-current="c.id === activeId ? 'true' : undefined"
          :title="c.name"
          @click="$emit('select', c.id)"
        >
          <span class="contact-avatar-wrapper">
            <user-avatar :name="c.name" :is-room="c.isRoom" />
          </span>
          <span class="contact-name">{{ c.name }}</span>
          <span v-if="c.unread" class="unread" :aria-label="`${c.unread} unread`">
            {{ c.unread > 99 ? '99+' : c.unread }}
          </span>
        </button>
      </li>
      <li v-if="conversations.length === 1" class="hint">
        Nobody else is here yet. Open another tab to chat with yourself.
      </li>
    </ul>
  </nav>
</template>

<script setup>
import UserAvatar from './UserAvatar.vue'

defineProps({
  conversations: { type: Array, required: true },
  activeId: { type: String, default: null }
})
defineEmits(['select'])
</script>

<style scoped>
.chat-sidebar {
  width: 240px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.header {
  font-size: 15px;
  padding: 20px 25px;
  border-bottom: 1px solid var(--line);
}

.contacts-list {
  list-style: none;
  margin: 0;
  padding: 0 0 20px;
  overflow-y: auto;
}

.contact-item {
  width: 100%;
  height: 67px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  border: none;
  border-bottom: 1px solid rgba(189, 204, 215, 0.5);
  background: none;
  padding: 0 15px;
  text-align: left;
}

.contact-item.active {
  background: var(--brand);
}

.contact-item:not(.active):hover {
  background: var(--brand-tint);
}

.contact-avatar-wrapper {
  position: relative;
  display: flex;
}

.contact-item:not(.room) .contact-avatar-wrapper::after {
  content: '';
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid var(--surface);
  background: var(--offline);
  position: absolute;
  right: -2px;
  bottom: -2px;
}

.contact-item.online .contact-avatar-wrapper::after {
  background: var(--online);
}

.contact-name {
  flex: 1;
  font-size: 14px;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contact-item:hover .contact-name,
.contact-item.active .contact-name {
  font-weight: 500;
}

.contact-item.active .contact-name {
  color: #fff;
}

.unread {
  background: var(--brand);
  color: #fff;
  border-radius: 10px;
  font-size: 11px;
  font-weight: bold;
  padding: 2px 7px;
}

.hint {
  padding: 15px 20px;
  font-size: 13px;
  color: #777;
  line-height: 1.4;
}

@media (max-width: 635px) {
  .chat-sidebar {
    width: 72px;
  }
  .header {
    padding: 20px 0;
    text-align: center;
    font-size: 0;
  }
  .header::before {
    content: 'Chats';
    font-size: 13px;
  }
  .contact-name, .hint {
    display: none;
  }
  .contact-item {
    justify-content: center;
    padding: 0;
    position: relative;
  }
  .unread {
    position: absolute;
    top: 8px;
    right: 6px;
  }
}
</style>
