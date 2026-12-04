import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { Server } from 'socket.io'
import { ChatState, GENERAL_ID, normalizeUsername } from './chat-state.js'

const PORT = Number(process.env.PORT) || 3000
const DIST_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  // Dev: Vite serves the client on another port and proxies /socket.io here,
  // so same-origin is enough in both dev and production.
  maxHttpBufferSize: 64 * 1024
})
const state = new ChatState()

app.get('/healthz', (_req, res) => res.json({ ok: true }))

if (existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR))
  // History-mode routing: any other GET returns the SPA shell.
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next()
    res.sendFile(join(DIST_DIR, 'index.html'))
  })
}

const userRoom = name => `user:${name}`

/** Send an event to everyone who can see a conversation. */
function toConversation (conversationId) {
  if (conversationId === GENERAL_ID) return io.to(GENERAL_ID)
  const [a, b] = state.membersOf(conversationId)
  return io.to(userRoom(a)).to(userRoom(b))
}

io.use((socket, next) => {
  const requested = socket.handshake.auth?.username
  if (requested == null || requested === '') {
    socket.data.username = state.guestName()
    return next()
  }
  const name = normalizeUsername(requested)
  if (!name) return next(new Error('Username must be 1–24 letters, numbers, spaces, - or _.'))
  socket.data.username = name
  next()
})

io.on('connection', socket => {
  const me = socket.data.username
  const cameOnline = state.connect(me)

  socket.join(GENERAL_ID)
  socket.join(userRoom(me))
  socket.emit('session', { user: state.publicUser(me), users: state.listUsers() })

  if (cameOnline) {
    socket.broadcast.emit('user:online', state.publicUser(me))
    io.to(GENERAL_ID).emit('message', state.addSystemMessage(`${me} joined the chat`))
  }

  socket.on('history', (conversationId, ack) => {
    if (typeof ack !== 'function') return
    if (!state.canAccess(me, conversationId)) return ack({ error: 'Not allowed' })
    ack({ messages: state.history(conversationId) })
  })

  socket.on('message:send', ({ conversationId, text } = {}, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {}
    if (!state.canAccess(me, conversationId)) return reply({ error: 'Not allowed' })
    const message = state.addMessage(conversationId, me, text)
    if (!message) return reply({ error: 'Message must be 1–1000 characters.' })
    toConversation(conversationId).emit('message', message)
    reply({ message })
  })

  socket.on('typing', ({ conversationId, isTyping } = {}) => {
    if (!state.canAccess(me, conversationId)) return
    toConversation(conversationId)
      .except(userRoom(me))
      .emit('typing', { conversationId, username: me, isTyping: Boolean(isTyping) })
  })

  socket.on('disconnect', () => {
    if (!state.disconnect(me)) return
    io.emit('typing:clear', { username: me })
    io.emit('user:offline', state.publicUser(me))
    io.to(GENERAL_ID).emit('message', state.addSystemMessage(`${me} left the chat`))
  })
})

httpServer.listen(PORT, () => {
  console.log(`chat server listening on http://localhost:${PORT}`)
})
