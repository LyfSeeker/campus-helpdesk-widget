# GJ School AI Assistant — Development Milestones & Task Tracker

## Phase 1: Project Inspection & Setup (Complete)
- [x] Inspect local development environment (Node v23.5.0, npm 11.1.0, PHP 8.2.12, MySQL 9.4, Docker 28.4.0)
- [x] Create `.env.example`, `.env` (gitignored), and `.gitignore`
- [x] Create MySQL multi-tenant schema (`database/schema.sql`) and ABC Public School seed (`database/seed_demo.sql`)
- [x] Create modular PHP 8.2 backend (`backend/public/index.php`, router, controllers, `AIProviderInterface`, `GeminiProvider`)
- [x] Scaffold Angular 19 frontend (`frontend/`)
- [x] Create `README.md`, `INTEGRATION_GUIDE.md`, and `TASKS.md`

## Phase 2: Chatbot Interface (Complete)
- [x] Demo host website for "ABC Public School" (`frontend/`)
- [x] Floating 58px circular AI button (bottom-right, tooltip, hover scale, custom AI icon)
- [x] Right-side sliding sidebar (400px desktop, up to 90vw, full-screen mobile, Escape key + backdrop close)
- [x] Sidebar header (school logo/badge, assistant name, subtitle, online indicator, close button)
- [x] Welcome message + configurable suggested question chips
- [x] Chat bubbles, formatted lists/links, typing indicator, auto-scroll, error/retry state
- [x] Bottom chat input (Enter to send, Shift+Enter newline, disabled during request, mobile-safe)
- [x] Style isolation via Shadow DOM

## Phase 3: Gemini Integration (Complete)
- [x] Configure live `GEMINI_API_KEY` in `.env` (server-side only; never exposed to browser)
- [x] Connect `ChatController` to `GeminiProvider` (`gemini-2.5-flash`) with grounded school knowledge & conversation history
- [x] Support English & Malayalam natural-language queries with structured source citations
- [x] Implement file-based rate limiting and AI token usage logging (`backend/storage/logs/ai_usage.jsonl`)
- [ ] Persist chat sessions, messages, and usage in MySQL once DB credentials are configured

## Phase 4: RAG & School File Uploads (Core File Pipeline Active)
- [x] PDF, DOCX, TXT/MD/CSV upload & pure-PHP extraction (`DocumentExtractor.php` + Gemini PDF fallback)
- [x] Text chunking & tenant-isolated storage (`KnowledgeStoreService.php`)
- [x] Upload/List/Delete API (`POST /api/documents/upload`, `GET /api/documents`, `DELETE /api/documents/{id}`) + UI uploader
- [x] Grounded chunk retrieval & exact filename source citations in chat answers
- [ ] Optional Qdrant vector DB + dense Gemini/OpenAI embedding search for large multi-document archives

## Phase 5: Multi-School Platform & Tenant Isolation (Pending)
- [ ] School CRUD + domain verification middleware
- [ ] Strict tenant isolation tests (School A vs School B)

## Phase 6: Admin Dashboards (Pending)
- [ ] Auth (login/logout, role-based access: `gj_super_admin`, `school_admin`)
- [ ] GJ Super Admin dashboard (schools, domains, usage/API consumption)
- [ ] School Admin dashboard (documents, FAQs, branding, analytics, unanswered questions)

## Phase 7: Standalone Embeddable Website Widget (`widget.js`) (Initial Handover Ready / External Testing Ongoing)
- [x] Standalone Shadow DOM `widget.js` (`backend/public/widget.js`) with `<script src=".../widget.js" data-school="SCHOOL_001">`
- [x] External HTML host demo page (`backend/public/external-site-demo.html`)
- [x] Developer integration documentation (`INTEGRATION_GUIDE.md`)
- [ ] Verify embedding across production PHP & Angular client websites with domain allowlisting

## Phase 8: Testing & Production Deployment (Pending)
- [ ] Mobile & cross-browser QA, English + Malayalam accuracy tests, MySQL persistence, HTTPS deployment guide
