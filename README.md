# Chat

Real-time chat built with **Vue 3** (Vite) and **socket.io 4** on an Express server.

- Join with a username, or as a guest
- A shared **General** room plus **direct messages** with anyone who has been online
- Online / offline presence and unread counts
- "Someone is typing…" indicator, per conversation
- Automatic reconnect; history is refetched after a reconnect

Messages and users live in the server's memory: restarting the server clears them.

## Run locally

Requires Node 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173 in two browser windows (or one normal and one private window) to chat between two users.
`npm run dev` runs the socket.io server on port 3000 and the Vite dev server on 5173, which proxies `/socket.io` to it.

To run the production build the way Render does:

```bash
npm run build
npm start
```

Then open http://localhost:3000.

## Deploy to Render

The repo includes a [`render.yaml`](render.yaml) Blueprint.

1. Push this repo to GitHub.
2. In Render, choose **New → Blueprint** and select the repo.
3. Render runs `npm ci && npm run build`, then `npm start`, and checks `/healthz`.

On the free plan the service sleeps after about 15 minutes without traffic, takes a few seconds to wake up, and loses chat history when it restarts.

## Project layout

```
server/index.js        Express + socket.io server, serves dist/ in production
server/chat-state.js   In-memory users, presence and message history
src/chat.js            Client socket connection and reactive chat state
src/views/             Login and Chat pages
src/components/        Navbar, sidebar, message list, avatar, spinner
```

## Socket events

| Client → server | Payload | Reply |
| --- | --- | --- |
| `history` | `conversationId` | `{ messages }` |
| `message:send` | `{ conversationId, text }` | `{ message }` or `{ error }` |
| `typing` | `{ conversationId, isTyping }` | none |

Server → client: `session`, `message`, `user:online`, `user:offline`, `typing`, `typing:clear`.
Conversation ids are `general` or `dm:<nameA>|<nameB>` with the two names sorted.
