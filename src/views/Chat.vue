<template>
  <div class="chat-page">
    <app-navbar />
    <div v-if="chat.status === 'reconnecting'" class="banner" role="status">
      Connection lost. Reconnecting…
    </div>
    <div class="chat-container">
      <chat-sidebar
        :conversations="conversations"
        :active-id="chat.activeId"
        @select="selectConversation"
      />
      <chat-main :conversation="activeConversation" />
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import AppNavbar from '../components/AppNavbar.vue'
import ChatSidebar from '../components/ChatSidebar.vue'
import ChatMain from '../components/ChatMain.vue'
import { chat, dmId, GENERAL_ID, selectConversation } from '../chat.js'

const conversations = computed(() => {
  const people = Object.values(chat.users)
    .filter(user => user.name !== chat.me)
    .sort((a, b) => (b.online - a.online) || a.name.localeCompare(b.name))
    .map(user => ({
      id: dmId(chat.me, user.name),
      name: user.name,
      online: user.online,
      isRoom: false
    }))
  const room = { id: GENERAL_ID, name: 'General', online: true, isRoom: true }
  return [room, ...people].map(c => ({ ...c, unread: chat.unread[c.id] ?? 0 }))
})

const activeConversation = computed(() =>
  conversations.value.find(c => c.id === chat.activeId) ?? conversations.value[0]
)

// Count messages from other tabs as unread while this tab is hidden.
function onVisibilityChange () {
  if (!document.hidden) chat.unread[chat.activeId] = 0
}
onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisibilityChange))
</script>

<style scoped>
.chat-page {
  background: url('../assets/chat-background.svg') no-repeat top center / cover;
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

.banner {
  background: #FFF4D6;
  color: #6B5000;
  text-align: center;
  padding: 8px;
  font-size: 14px;
}

.chat-container {
  background: var(--surface);
  box-shadow: 0 2px 36px rgba(45, 49, 63, 0.36);
  border-radius: 6px;
  margin: 40px auto;
  max-width: 900px;
  width: calc(100% - 20px);
  height: calc(100vh - 140px);
  min-height: 420px;
  display: flex;
}

@media (max-width: 635px) {
  .chat-container {
    margin: 10px auto;
    height: calc(100vh - 70px);
  }
}
</style>
