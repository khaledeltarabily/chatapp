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

To run the production build the way Railway does:

```bash
npm install
npm run build
npm start
```

Then open http://localhost:3000.

## Deploy to Railway

The repo includes a [`railway.json`](railway.json) config, which Railway reads on every deploy.

1. Push this repo to GitHub.
2. In Railway, create a new project from the GitHub repo. Install Railway's GitHub App for the repo when it asks.
3. Railway installs dependencies with `npm install`, runs `npm run build`, starts the app with `npm start`, and checks `/healthz`. It takes the Node version from `.node-version`.
4. If the service has no public URL yet, generate a domain under the service's **Settings → Networking**.

Every push to `master` deploys again. Chat history is lost on each deploy or restart.

Keep `npm ci` out of the build command. Railway's builder installs dependencies in its own step before the build, and `npm ci` in the build step fails with `EBUSY` on `node_modules/.vite`, a cache folder Railway mounts during the build.

### Render

[`render.yaml`](render.yaml) is a Render Blueprint for the same app (**New → Blueprint** in Render). Render asks for a card to verify your account, even on the free plan.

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
