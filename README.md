# School & Campus Helpdesk Chatbot Widget

A multi-tenant, drop-in AI helpdesk chatbot widget (`backend/public/widget.js`) backed by a modular PHP 8.2 REST API (`backend/`) and optional MySQL schema (`database/`).

> **Note for Web Development Team:** You only need `backend/` and `database/` to host the chatbot service and embed it across your already-built school or college websites. The `frontend/` folder is strictly a local showcase demo page used to preview the widget and is not required for client deployments.

---

## Quick Integration Into Already-Built School Websites (1 Line)

Paste this single tag before the closing `</body>` tag on **any existing PHP, HTML, WordPress, Laravel, React, or Angular school website**:

```html
<script
  src="https://your-chatbot-host.example/widget.js"
  data-school="SCHOOL_001"
></script>
```

For full attribute options, CORS configuration, and onboarding `SCHOOL_002`, `SCHOOL_003`, etc., see:
- [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md)
- [TEAM_HANDOVER.md](TEAM_HANDOVER.md)

---

## Repository Structure

- `backend/` (**Required for Deployment**): Standalone PHP 8.2 REST API + `backend/public/widget.js` (Shadow DOM isolated floating button and chat panel) + multi-provider AI switching (`GeminiProvider` / `OpenAIProvider`).
- `database/` (**Optional Multi-School DB**): `schema.sql` and `seed_demo.sql` for onboarding separate school brands, colors, contacts, and knowledge bases.
- `frontend/` (**Local Demo Site Only**): Standalone Angular 19 showcase website demonstrating how `<script src=".../widget.js">` looks inside a host school page. Safe to omit when deploying the chatbot for client school sites.

---

## Local Testing URLs

- **Standalone HTML External Integration Demo** (zero Angular): `http://127.0.0.1:8000/external-site-demo.html`
- **PHP Backend API Health & Active Model**: `http://127.0.0.1:8000/api/health`
- **Local Demo School Showcase** (optional): `http://localhost:4200`

### Running Locally

1. Copy `.env.example` to `.env` and add `GEMINI_API_KEY` or `OPENAI_API_KEY`.
2. Start the PHP chatbot backend on port `8000`:
   ```powershell
   C:\xampp\php\php.exe -S 127.0.0.1:8000 -t backend/public
   ```
3. *(Optional)* Import `database/schema.sql` and `database/seed_demo.sql` into MySQL and set `DB_PASSWORD` in `.env`.
