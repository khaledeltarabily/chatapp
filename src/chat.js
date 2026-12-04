import { reactive } from 'vue'
import { io } from 'socket.io-client'

export const GENERAL_ID = 'general'
const STORAGE_KEY = 'chatapp:username'
const ACK_TIMEOUT = 8000

/** Same rule as the server: a DM id is both names, sorted. */
export function dmId (a, b) {
  return 'dm:' + [a, b].sort().join('|')
}

function initialState () {
  return {
    status: 'idle', // idle | connecting | connected | reconnecting
    me: null,
    users: {}, // name -> { name, online, lastSeen }
    messages: {}, // conversationId -> message[]
    loaded: {}, // conversationId -> true once history arrived
    unread: {}, // conversationId -> count
    typing: {}, // conversationId -> { username: true }
    activeId: GENERAL_ID
  }
}

export const chat = reactive(initialState())
let socket = null

export function savedUsername () {
  return sessionStorage.getItem(STORAGE_KEY)
}

/**
 * Connect as `username` (null joins as a guest).
 * Resolves once the server accepts the session, rejects with its error.
 */
export function connect (username) {
  disconnect()
  chat.status = 'connecting'
  socket = io({ auth: { username } })

  return new Promise((resolve, reject) => {
    let settled = false

    socket.on('connect_error', error => {
      if (settled) return
      settled = true
      disconnect()
      reject(error)
    })

    socket.on('session', ({ user, users }) => {
      // Keep the same name (important for guests) if socket.io reconnects.
      socket.auth = { username: user.name }
      sessionStorage.setItem(STORAGE_KEY, user.name)
      chat.me = user.name
      chat.status = 'connected'
      chat.users = Object.fromEntries(users.map(u => [u.name, u]))
      // After a reconnect the server may have restarted: refetch what is open.
      chat.loaded = {}
      loadHistory(chat.activeId).catch(error => console.warn('history failed', error))
      if (!settled) {
        settled = true
        resolve(user)
      }
    })

    socket.io.on('reconnect_attempt', () => { chat.status = 'reconnecting' })
    socket.on('disconnect', () => {
      if (chat.me) chat.status = 'reconnecting'
      chat.typing = {}
    })

    socket.on('message', addMessage)
    socket.on('user:online', user => { chat.users[user.name] = user })
    socket.on('user:offline', user => { chat.users[user.name] = user })

    socket.on('typing', ({ conversationId, username, isTyping }) => {
      const current = { ...chat.typing[conversationId] }
      if (isTyping) current[username] = true
      else delete current[username]
      chat.typing[conversationId] = current
    })
    socket.on('typing:clear', ({ username }) => {
      for (const id of Object.keys(chat.typing)) {
        const { [username]: _removed, ...rest } = chat.typing[id]
        chat.typing[id] = rest
      }
    })
  })
}

export function disconnect () {
  if (!socket) return
  socket.removeAllListeners()
  socket.io.removeAllListeners()
  socket.disconnect()
  socket = null
}

export function logout () {
  disconnect()
  sessionStorage.removeItem(STORAGE_KEY)
  Object.assign(chat, initialState())
}

function addMessage (message) {
  const id = message.conversationId
  const list = chat.messages[id] ?? (chat.messages[id] = [])
  if (list.some(m => m.id === message.id)) return
  list.push(message)

  const fromSomeoneElse = !message.system && message.from !== chat.me
  if (fromSomeoneElse && (id !== chat.activeId || document.hidden)) {
    chat.unread[id] = (chat.unread[id] ?? 0) + 1
  }
}

export async function loadHistory (conversationId) {
  if (!socket || chat.loaded[conversationId]) return
  const res = await socket.timeout(ACK_TIMEOUT).emitWithAck('history', conversationId)
  if (res.error) throw new Error(res.error)
  // Keep anything that arrived live while history was in flight.
  const known = new Set(res.messages.map(m => m.id))
  const live = (chat.messages[conversationId] ?? []).filter(m => !known.has(m.id))
  chat.messages[conversationId] = [...res.messages, ...live]
  chat.loaded[conversationId] = true
}

export function selectConversation (conversationId) {
  if (chat.activeId !== conversationId) setTyping(false)
  chat.activeId = conversationId
  chat.unread[conversationId] = 0
  return loadHistory(conversationId)
}

export async function sendMessage (text) {
  if (!socket) throw new Error('Not connected')
  const res = await socket
    .timeout(ACK_TIMEOUT)
    .emitWithAck('message:send', { conversationId: chat.activeId, text })
  if (res.error) throw new Error(res.error)
  addMessage(res.message)
  return res.message
}

let typingFor = null
export function setTyping (isTyping) {
  if (!socket) return
  if (isTyping) {
    if (typingFor === chat.activeId) return
    typingFor = chat.activeId
    socket.emit('typing', { conversationId: typingFor, isTyping: true })
  } else if (typingFor) {
    socket.emit('typing', { conversationId: typingFor, isTyping: false })
    typingFor = null
  }
}
