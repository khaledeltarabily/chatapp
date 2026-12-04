import { randomUUID } from 'node:crypto'

export const GENERAL_ID = 'general'
const HISTORY_LIMIT = 200
const MAX_MESSAGE_LENGTH = 1000
const USERNAME_PATTERN = /^[\p{L}\p{N} _-]{1,24}$/u

/** Trimmed, validated username, or null if it is not allowed. */
export function normalizeUsername (value) {
  if (typeof value !== 'string') return null
  const name = value.trim().replace(/\s+/g, ' ')
  if (!USERNAME_PATTERN.test(name)) return null
  if (name.toLowerCase() === 'server') return null
  return name
}

/** Direct-message conversation id for two users, independent of order. */
export function dmId (a, b) {
  return 'dm:' + [a, b].sort().join('|')
}

/**
 * In-memory chat state: who is online and recent message history.
 * Everything resets when the server restarts.
 */
export class ChatState {
  constructor () {
    this.connections = new Map() // username -> open socket count
    this.lastSeen = new Map() // username -> ISO time, for users seen this run
    this.conversations = new Map() // conversationId -> message[]
  }

  guestName () {
    let name
    do {
      name = `Guest ${Math.floor(1000 + Math.random() * 9000)}`
    } while (this.connections.has(name))
    return name
  }

  /** Returns true if this is the user's first open connection. */
  connect (username) {
    const count = this.connections.get(username) ?? 0
    this.connections.set(username, count + 1)
    this.lastSeen.set(username, new Date().toISOString())
    return count === 0
  }

  /** Returns true if the user has no open connections left. */
  disconnect (username) {
    const count = (this.connections.get(username) ?? 1) - 1
    this.lastSeen.set(username, new Date().toISOString())
    if (count > 0) {
      this.connections.set(username, count)
      return false
    }
    this.connections.delete(username)
    return true
  }

  publicUser (username) {
    return {
      name: username,
      online: this.connections.has(username),
      lastSeen: this.lastSeen.get(username) ?? null
    }
  }

  listUsers () {
    return [...this.lastSeen.keys()].map(name => this.publicUser(name))
  }

  membersOf (conversationId) {
    if (typeof conversationId !== 'string' || !conversationId.startsWith('dm:')) return []
    return conversationId.slice(3).split('|')
  }

  canAccess (username, conversationId) {
    if (conversationId === GENERAL_ID) return true
    const members = this.membersOf(conversationId)
    return members.length === 2 &&
      members.includes(username) &&
      dmId(members[0], members[1]) === conversationId &&
      members.every(name => this.lastSeen.has(name))
  }

  history (conversationId) {
    return this.conversations.get(conversationId) ?? []
  }

  #store (message) {
    const list = this.conversations.get(message.conversationId) ?? []
    list.push(message)
    if (list.length > HISTORY_LIMIT) list.splice(0, list.length - HISTORY_LIMIT)
    this.conversations.set(message.conversationId, list)
    return message
  }

  addMessage (conversationId, from, text) {
    if (typeof text !== 'string') return null
    const body = text.trim()
    if (!body || body.length > MAX_MESSAGE_LENGTH) return null
    return this.#store({
      id: randomUUID(),
      conversationId,
      from,
      text: body,
      sentAt: new Date().toISOString(),
      system: false
    })
  }

  addSystemMessage (text) {
    return this.#store({
      id: randomUUID(),
      conversationId: GENERAL_ID,
      from: null,
      text,
      sentAt: new Date().toISOString(),
      system: true
    })
  }
}
