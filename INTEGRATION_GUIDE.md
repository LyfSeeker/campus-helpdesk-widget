# GJ School AI Assistant — Web Team Integration Guide

## Overview
GJ Infotech's web development team does **not** need to build a chatbot per school or modify the Angular admin codebase to install the AI assistant on a client school's website.

Just paste **one `<script>` tag** before the closing `</body>` tag of any PHP, HTML, WordPress, Laravel, or Angular website.

## Production Embed Snippet
```html
<script
  src="https://ai.gjinfotech.net/widget.js"
  data-school="SCHOOL_001"
></script>
```

## Local Development Embed Snippet
```html
<script
  src="http://127.0.0.1:8000/widget.js"
  data-school="SCHOOL_001"
></script>
```

## Attributes
- `data-school` *(required)*: The unique school code (e.g. `SCHOOL_001`, `SCHOOL_002`).
- `data-api-url` *(optional)*: Override the backend API base URL if `widget.js` is hosted on a CDN separate from the API server.

## How Isolation Works
- `widget.js` creates `<div id="gj-school-ai-widget-host">` and attaches a **Shadow DOM** root.
- Host website CSS (Bootstrap, Tailwind, custom school themes) cannot break the widget, and widget styles cannot leak into the host website.
- Zero third-party JS dependencies (`Zone.js` safe for Angular host sites).
- Gemini API keys remain strictly on the PHP backend — never exposed in browser JavaScript.
