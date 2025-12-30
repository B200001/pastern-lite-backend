# Pastebin-Lite Backend

This is the backend service for **Pastebin-Lite**, a minimal Pastebin-style application.
It allows users to create text pastes, retrieve them via API or HTML, and apply optional
constraints such as time-based expiry (TTL) and view-count limits.

The backend is built using **Node.js + Express** and is deployed as a **serverless
application on Vercel**.

---

## Features

- Create text pastes
- Optional constraints:
  - Time-to-live (TTL)
  - Maximum number of views
- Fetch paste content via API (JSON)
- View paste via browser (HTML)
- Deterministic time support for automated tests
- Persistent storage (Redis)
- Safe HTML rendering (prevents XSS)
- Health check endpoint

---

## Tech Stack

- Node.js (v20+)
- Express
- Upstash Redis (persistence layer)
- Vercel Serverless Functions

---

## Persistence Layer

This backend uses **Upstash Redis** as its persistence layer.

### Why Redis?
- Works reliably in serverless environments
- Persists data across requests
- Supports counters and expiry logic
- No in-memory or global mutable state

Each paste is stored as a Redis key with:
- `content`
- `views`
- `max_views` (optional)
- `expires_at` timestamp (optional)

---

