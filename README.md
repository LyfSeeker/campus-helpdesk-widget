# GJ School AI Assistant

A scalable, multi-tenant AI virtual assistant platform built for **GJ Infotech** (`ai.gjinfotech.net` proposed) to integrate into school and college websites across PHP, Angular, and other web stacks.

## How It Works for GJ Infotech Web Developers

We maintain **one central AI platform** (`backend/` + `frontend/`) and hand over a **single-line embed script** (`widget.js`) to the web development team for every school website they build:

```html
<script src="http://127.0.0.1:8000/widget.js" data-school="SCHOOL_001"></script>
```

See [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md) for details.

## Demo URLs (Local Development)

- **Angular ABC Public School Showcase**: `http://localhost:4200`
- **Standalone HTML External Site Demo** (uses `<script src=".../widget.js">`): `http://127.0.0.1:8000/external-site-demo.html`
- **PHP Backend API Health**: `http://127.0.0.1:8000/api/health`

## Running Manually

### 1. Environment Configuration
```powershell
Copy-Item .env.example .env
# Add your GEMINI_API_KEY (and optional MySQL DB_PASSWORD) inside .env
```

### 2. PHP Backend API (Port 8000)
```powershell
C:\xampp\php\php.exe -S 127.0.0.1:8000 -t backend/public
```

### 3. Angular Frontend (Port 4200)
```powershell
cd frontend
npm install
npm start
```

### 4. Optional Database Setup (MySQL)
Set `DB_PASSWORD` in `.env` and import:
```sql
SOURCE database/schema.sql;
SOURCE database/seed_demo.sql;
```
