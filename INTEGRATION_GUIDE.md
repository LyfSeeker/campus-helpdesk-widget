# Web Team Chatbot Integration Guide

## Overview

Your web development team does **not** need to build a chatbot per school website or touch the `frontend/` Angular showcase folder.

Host `backend/` once on your PHP server, then paste **one `<script>` tag** before `</body>` on every existing PHP, HTML, WordPress, Laravel, React, or Angular school website you already maintain.

---

## 1. Production Embed Snippet (Existing School Websites)

```html
<script
  src="https://your-chatbot-domain.com/widget.js"
  data-school="SCHOOL_001"
></script>
```

If `widget.js` is served from a separate CDN domain from the API:

```html
<script
  src="https://cdn.example.com/widget.js"
  data-school="SCHOOL_001"
  data-api-url="https://api.example.com"
></script>
```

## 2. Local Development Embed Snippet

```html
<script
  src="http://127.0.0.1:8000/widget.js"
  data-school="SCHOOL_001"
></script>
```

---

## 3. Onboarding Additional Existing School Websites (`SCHOOL_002`, `SCHOOL_003`, ...)

1. **Allow the school website origin in `.env`:**
   ```env
   ALLOWED_ORIGINS=https://school-one.edu.in,https://school-two.edu.in
   ```
2. **Create a school record in MySQL** (via `database/schema.sql`) with its unique `school_code`, school name, brand primary color, logo URL, welcome message, and knowledge base facts/documents.
3. **Paste the `<script>` tag** onto that existing school website with its matching `data-school="SCHOOL_002"`.

---

## 4. Attributes & Isolation

- `data-school` *(required)*: Unique school identifier (`SCHOOL_001`, `SCHOOL_002`, etc.).
- `data-api-url` *(optional)*: Explicit backend API base URL if hosted on a different origin from `widget.js`.
- `data-color`, `data-position` (`bottom-right` | `bottom-left`), `data-title`, `data-subtitle`, `data-logo`, `data-welcome`, `data-allow-uploads` (`true` | `false`) *(optional)*: Override school branding or upload toggle per page directly in HTML if needed; otherwise loaded automatically from `/api/widget/config`.
- **Shadow DOM Isolation:** `widget.js` mounts inside `#gj-school-ai-widget-host` using a Shadow DOM root, so host website CSS (Bootstrap, Tailwind, custom school themes) will never break the chatbot UI, and chatbot styles will never leak onto host websites.
- **Security:** AI API keys remain strictly on the PHP backend inside `.env` and are never exposed in frontend code.
