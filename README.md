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

Railway keeps this app's build and deploy settings in its dashboard, not in the repo.

1. Push this repo to GitHub.
2. In Railway, create a new project from the GitHub repo. Install Railway's GitHub App for the repo when it asks. Railway starts the first deploy right away.
3. In the service's **Settings**, set the values below. Railway holds the changes until you click **Deploy**.
   - **Custom Build Command:** `npm run build`
   - **Custom Start Command:** `npm start`
   - **Healthcheck Path:** `/healthz`
4. If the service has no public URL yet, generate a domain under **Settings → Networking**.

When it creates the project, Railway may copy the build command, health check and a `NODE_VERSION` variable from `render.yaml`. The copied build command, `npm ci && npm run build`, fails on Railway, so the first deploy fails until you change it. Railway already installs dependencies with `npm install` in its own step, and `npm ci` in the build step fails with `EBUSY` on `node_modules/.vite`, a cache folder Railway mounts during the build.

Railway takes the Node version from `.node-version`. Every push to `master` deploys again, and chat history is lost on each deploy or restart.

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
