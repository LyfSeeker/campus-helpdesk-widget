# Chatbot Deployment & Web Team Handover Guide

This guide explains how the web development team can take the chatbot service (`backend/` + `database/`) from this repository, switch AI keys or models without changing code, and embed `widget.js` onto already-built school websites.

> Note: The `frontend/` Angular showcase website is only a local sample host page and is not needed for integrating the chatbot into client school websites.

---

## 1. Switching AI Providers or API Keys (Zero Code Changes)

All AI keys live in **one file** on the backend server: `.env` (in the project root).
Editing `.env` takes effect **immediately on the next chat request** with no code changes or frontend builds required.

### Option A: Simplest Auto-Detect (`AI_API_KEY`)
In `.env`, keep `AI_PROVIDER=auto` and paste either a Gemini key or an OpenAI key (`sk-...`) into `AI_API_KEY` (leave `GEMINI_API_KEY` and `OPENAI_API_KEY` empty):
```env
AI_PROVIDER=auto
AI_API_KEY=sk-your-openai-api-key-here
```
- Keys starting with `sk-` automatically select **OpenAI** (`gpt-4o-mini`).
- Otherwise, the backend automatically uses **Google Gemini** (`gemini-2.5-flash`).

### Option B: Explicit Provider Keys
```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-your-openai-api-key-here
OPENAI_CHAT_MODEL=gpt-4o-mini
```
*(Clearing `GEMINI_API_KEY` and filling `OPENAI_API_KEY` also switches to OpenAI automatically.)*

### Verify Active Provider & Model in 2 Seconds
Open `/api/health` in your browser (e.g. `http://127.0.0.1:8000/api/health`):
- Check `"active_ai_provider": "gemini"` or `"openai"`
- Check `"active_model": "gemini-2.5-flash"` or `"gpt-4o-mini"`
- Check `"ai_configured": true`

---

## 2. Embedding on Any Existing School Website (1 Line)

Paste this tag before `</body>` on any existing PHP, HTML, WordPress, Laravel, or Angular school site:
```html
<script
  src="https://your-chatbot-host.example/widget.js"
  data-school="SCHOOL_001"
></script>
```
- Local testing URL: `http://127.0.0.1:8000/widget.js`
- External test page: `http://127.0.0.1:8000/external-site-demo.html`
- Uses Shadow DOM so existing client school website CSS/JS never interferes with the widget.
- Never put API keys in frontend HTML/JS.

---

## 3. Multi-School Database Setup (`SCHOOL_001`, `SCHOOL_002`, ...)

- **Active MySQL Lookup + Automatic Fallback**: `WidgetConfigController`, `ChatController`, and `DocumentController` query MySQL first via `SchoolRepository` (`schools`, `school_ai_settings`, `school_faqs`, `document_chunks`, `school_domains`), and automatically fall back to `DemoKnowledgeService` for `SCHOOL_001` when MySQL is unavailable.
- **Production MySQL Multi-School Schema**: Import `database/schema.sql` and `database/seed_demo.sql` into MySQL and set `DB_PASSWORD` in `.env`. A ready-to-copy `SCHOOL_002` SQL template is included at the bottom of `database/seed_demo.sql`.
- **Allowed School Websites (CORS)**: Add client school domains either in `.env` (`ALLOWED_ORIGINS=https://school1.edu.in,https://school2.edu.in`) or in the MySQL `school_domains` table (`status = 'active'`). Set `APP_URL` in `.env` so relative logo URLs resolve cleanly.

---

## 4. Protected Document Upload API (`ADMIN_API_KEY`)

School knowledge upload and delete endpoints (`/api/documents`, `/api/documents/upload`, `/api/documents/{id}`) require `ADMIN_API_KEY` configured in `.env`.
Send the admin key on every request using either header:
```http
X-Admin-Key: your-admin-api-key
```
or:
```http
Authorization: Bearer your-admin-api-key
```

