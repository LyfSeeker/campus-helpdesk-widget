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

### Option B: Explicit Provider Keys & Custom OpenAI-Compatible Endpoint (Ollama / OpenRouter / Groq)
```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-your-openai-api-key-here
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_CHAT_MODEL=gpt-4o-mini
```
*(Clearing `GEMINI_API_KEY` and filling `OPENAI_API_KEY` also switches to OpenAI automatically. For self-hosted **Ollama**, set `OPENAI_BASE_URL=http://127.0.0.1:11434/v1`, `OPENAI_CHAT_MODEL=qwen2.5:3b`, and leave `OPENAI_API_KEY=` blank.)*

### Option C: Automatic Mid-Request AI Failover (`Gemini <-> OpenAI`)
Configure **both** `GEMINI_API_KEY` and `OPENAI_API_KEY` (or a local `OPENAI_BASE_URL` such as Ollama) in `.env`:
- `ChatController` iterates through `AIProviderFactory::resolveOrdered($schoolCode)` in priority order (`AI_PROVIDER` primary first, backup second).
- Each provider already retries transient `429`/timeout/`5xx` errors once, and if the primary still fails, the same parent request fails over automatically to the backup provider without erroring out (returning `"failover_from"` in JSON for diagnostics).

### Verify Active Provider, Model & Failover Chain in 2 Seconds
Open `/api/health` in your browser (e.g. `http://127.0.0.1:8000/api/health`):
- Check `"active_ai_provider": "gemini"` or `"openai"`
- Check `"active_model": "gemini-2.5-flash"` or `"gpt-4o-mini"`
- Check `"failover_providers": ["openai"]` (empty `[]` if only one provider is configured)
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

- **Active MySQL Lookup + Elasticsearch + Snapshot Fallback**: `WidgetConfigController`, `ChatController`, and `DocumentController` query MySQL first via `SchoolRepository` (`schools`, `school_ai_settings`, `school_faqs`, `document_chunks`, `school_domains`). Whenever `ES_URL` is configured in `.env`, `ElasticsearchKnowledgeService` automatically queries Elasticsearch per `school_code` (returning only the top `MAX_CONTEXT_SECTIONS` snippets to save AI tokens; adjust `ES_INDEX`, `ES_SCHOOL_FIELD`, `ES_TITLE_FIELD`, `ES_CONTENT_FIELD`, `ES_API_KEY`/`ES_USERNAME` in `.env` with zero PHP changes). Whenever MySQL serves a school, a local snapshot is saved to `backend/storage/cache/snapshots/<SCHOOL_CODE>.json`. If MySQL later disconnects temporarily, `SCHOOL_002+` schools stay online from their snapshot and `buildFallbackReply()` ranks matching DB/snapshot/ES snippets before falling back to contact info (`SCHOOL_001` also falls back to `DemoKnowledgeService`).
- **Production MySQL Multi-School Schema**: Import `database/schema.sql` and `database/seed_demo.sql` into MySQL and set `DB_PASSWORD` in `.env`. A ready-to-copy `SCHOOL_002` SQL template is included at the bottom of `database/seed_demo.sql`.
- **Allowed School Websites (CORS)**: Add client school domains either in `.env` (`ALLOWED_ORIGINS=https://school1.edu.in,https://school2.edu.in`) or in the MySQL `school_domains` table (`status = 'active'`). Set `APP_URL` in `.env` so relative logo URLs resolve cleanly.

---

## 4. Protected Admin Endpoints (`ADMIN_API_KEY`)

Document management endpoints (`/api/documents`, `/api/documents/upload`, `/api/documents/{id}`), cache clearing (`/api/cache/invalidate` — pass `school_code` or omit to clear all schools after ES/DB updates), and the token/cost estimator (`/api/usage/summary`) require `ADMIN_API_KEY` configured in `.env`.
Send the admin key on every request using either header:
```http
X-Admin-Key: your-admin-api-key
```
or:
```http
Authorization: Bearer your-admin-api-key
```

---

## 5. Low-Token Mode, Caching & Single-Key Multi-School Scaling

- **One API key powers all schools:** `AIProviderFactory` uses the central `GEMINI_API_KEY` (or `OPENAI_API_KEY` / `AI_API_KEY`) for all `SCHOOL_001`, `SCHOOL_002`, etc. websites automatically. Optional per-school override keys (e.g. `SCHOOL_002_GEMINI_API_KEY`) can be set in `.env` if needed.
- **Minimal token waste:**
  - `GEMINI_THINKING_BUDGET=0` disables hidden reasoning tokens on simple school FAQs.
  - Only the top `MAX_CONTEXT_SECTIONS=4` relevant school sections and last 4 turns (`400` chars each) are sent per request.
  - Simple greetings (`hi`, `hello`, `bye`, `നമസ്കാരം`, `നന്ദി`) and repeated standalone FAQs (`CHAT_CACHE_TTL_SECONDS=86400`) are answered with **0 AI tokens**.
  - Set `ALLOW_VISITOR_FILE_UPLOADS=false` in `.env` (or `data-allow-uploads="false"` on `<script>`) on public school websites if you want to disable visitor PDF/image uploads and prevent large multi-token attachment requests.
  - Per-school `DEFAULT_MONTHLY_TOKEN_LIMIT=1000000` guards against runaway monthly bills.
- **Live token & cost estimate:** Call `GET /api/usage/summary` (with `X-Admin-Key`) to inspect real `avg_input_per_ai_call`, `avg_output_per_ai_call`, cache savings %, and USD/INR projections per 1,000 chats.


