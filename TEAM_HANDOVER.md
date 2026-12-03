# GJ School AI Assistant — Web Development Team Handover Guide

This guide explains how GJ Infotech's web development team can maintain, switch AI keys/providers, and embed the chatbot on any client website **without modifying PHP or Angular code**.

---

## 1. Switching AI Providers or API Keys (Zero Code Changes)

All AI keys live in **one file** on the backend server: `.env` (in the project root).
Editing `.env` takes effect **immediately on the next chat request** — no code changes and no Angular rebuild needed.

### Option A — Simplest: Paste any key into `AI_API_KEY` (Auto-Detect)
In `.env`, keep `AI_PROVIDER=auto` and paste either a Gemini key or an OpenAI key (`sk-...`) into `AI_API_KEY` (and leave `GEMINI_API_KEY` / `OPENAI_API_KEY` empty):
```env
AI_PROVIDER=auto
AI_API_KEY=sk-your-openai-api-key-here
```
- If the key starts with `sk-`, the backend automatically uses **OpenAI** (`gpt-4o-mini`).
- Otherwise, it automatically uses **Google Gemini** (`gemini-2.5-flash`).

### Option B — Explicit Provider Keys
You can also set `GEMINI_API_KEY` or `OPENAI_API_KEY` individually:
```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-your-openai-api-key-here
OPENAI_CHAT_MODEL=gpt-4o-mini
```
*(Even if you forget to change `AI_PROVIDER`, clearing `GEMINI_API_KEY` and filling `OPENAI_API_KEY` automatically switches to OpenAI.)*

### Verify Active Provider & Model in 2 Seconds
Open `/api/health` in your browser (e.g. `http://127.0.0.1:8000/api/health`):
- Check `"active_ai_provider": "gemini"` or `"openai"`
- Check `"active_model": "gemini-2.5-flash"` or `"gpt-4o-mini"`
- Check `"ai_configured": true`

---

## 2. Embedding on Any School Website (1 Line)

Paste this tag before `</body>` on any PHP, HTML, WordPress, Laravel, or Angular website:
```html
<script
  src="https://ai.gjinfotech.net/widget.js"
  data-school="SCHOOL_001"
></script>
```
- Local testing URL: `http://127.0.0.1:8000/widget.js`
- External test page: `http://127.0.0.1:8000/external-site-demo.html`
- Uses Shadow DOM so client website CSS/JS never interferes with the widget.
- Never put API keys in frontend HTML/JS.

---

## 3. Where School Content & Branding Live (Current vs. Multi-School DB)

- **Currently (Demo `SCHOOL_001`)**: School profile, colors, welcome message, suggested questions, and facts are in `backend/src/Services/DemoKnowledgeService.php`.
- **Database Schema Ready**: `database/schema.sql` and `database/seed_demo.sql` contain the full multi-school MySQL schema for onboarding `SCHOOL_002`, `SCHOOL_003`, etc.
