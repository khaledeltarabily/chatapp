import { createRouter, createWebHistory } from 'vue-router'
import Login from './views/Login.vue'
import Chat from './views/Chat.vue'
import { chat, connect, savedUsername } from './chat.js'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/login' },
    { path: '/login', name: 'login', component: Login },
    { path: '/chat', name: 'chat', component: Chat, meta: { requiresSession: true } },
    { path: '/:pathMatch(.*)*', redirect: '/login' }
  ]
})

router.beforeEach(async to => {
  if (to.meta.requiresSession && !chat.me) {
    // After a page reload, rejoin with the name used in this tab.
    const saved = savedUsername()
    if (!saved) return { name: 'login' }
    try {
      await connect(saved)
    } catch {
      return { name: 'login' }
    }
  }
  if (to.name === 'login' && chat.me) return { name: 'chat' }
})

export default router
