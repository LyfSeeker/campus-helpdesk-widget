/**
 * GJ School AI Assistant — Standalone Embeddable Widget (v2.4)
 * Usage on any PHP, Angular, HTML, or CMS website:
 *   <script src="https://ai.gjinfotech.net/widget.js" data-school="SCHOOL_001"></script>
 *
 * Optional attributes: data-api-url, data-color, data-position, data-title, data-logo
 * Completely isolated via Shadow DOM — zero CSS or JS conflicts with host websites.
 */
(function () {
  'use strict';

  if (window.__gjSchoolAiWidgetLoaded && document.getElementById('gj-school-ai-widget-host')) {
    return;
  }
  window.__gjSchoolAiWidgetLoaded = true;

  var scriptEl = document.currentScript;
  if (!scriptEl) {
    var scripts = document.getElementsByTagName('script');
    for (var i = scripts.length - 1; i >= 0; i--) {
      if (scripts[i].src && scripts[i].src.indexOf('widget.js') !== -1) {
        scriptEl = scripts[i];
        break;
      }
    }
  }

  var rawSchool = (scriptEl && scriptEl.getAttribute('data-school')) || 'SCHOOL_001';
  var schoolCode = String(rawSchool).trim().toUpperCase() || 'SCHOOL_001';
  var explicitApi = scriptEl && scriptEl.getAttribute('data-api-url');
  var attrOverrides = {
    primary_color: scriptEl && scriptEl.getAttribute('data-color'),
    widget_position: scriptEl && scriptEl.getAttribute('data-position'),
    assistant_name: scriptEl && scriptEl.getAttribute('data-title'),
    assistant_subtitle: scriptEl && scriptEl.getAttribute('data-subtitle'),
    logo_url: scriptEl && scriptEl.getAttribute('data-logo'),
    welcome_message: scriptEl && scriptEl.getAttribute('data-welcome'),
    allow_file_uploads: scriptEl && scriptEl.getAttribute('data-allow-uploads'),
  };
  var apiBase = '';

  if (explicitApi) {
    apiBase = explicitApi.replace(/\/+$/, '');
  } else if (scriptEl && scriptEl.src) {
    try {
      apiBase = new URL(scriptEl.src, window.location.href).origin;
    } catch (_) {
      apiBase = window.location.origin;
    }
  } else {
    apiBase = window.location.origin;
  }

  if (document.head && !document.getElementById('gj-ai-font-link')) {
    var fontLink = document.createElement('link');
    fontLink.id = 'gj-ai-font-link';
    fontLink.rel = 'stylesheet';
    fontLink.href =
      'https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Noto+Sans+Malayalam:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap';
    document.head.appendChild(fontLink);
  }

  var storageKey = 'gj_school_ai_' + schoolCode;
  function loadStoredSession() {
    try {
      var raw = window.sessionStorage ? window.sessionStorage.getItem(storageKey) : null;
      if (!raw) {
        return null;
      }
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    } catch (_) {
      // Ignore storage access errors in sandboxed iframes
    }
    return null;
  }

  function saveStoredSession(sessionId, messages) {
    try {
      if (!window.sessionStorage) {
        return;
      }
      var cleanMessages = (messages || [])
        .filter(function (m) { return !m.isError && !m.isStreaming; })
        .slice(-30)
        .map(function (m) {
          return {
            role: m.role,
            content: m.content,
            sources: m.sources || [],
            attachments: m.attachments || [],
          };
        });
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({ sessionId: sessionId, messages: cleanMessages })
      );
    } catch (_) {
      // Ignore storage quota / privacy errors
    }
  }

  function clearStoredSession() {
    try {
      if (window.sessionStorage) {
        window.sessionStorage.removeItem(storageKey);
      }
    } catch (_) {
      // Ignore
    }
  }

  var stored = loadStoredSession();
  var isDemoSchool = schoolCode === 'SCHOOL_001';
  var defaultFallbackLogo = apiBase + '/assets/gj-chatbot-logo.svg?v=3';

  var state = {
    isOpen: false,
    isLoading: false,
    sessionId: (stored && stored.sessionId) || ('sess_' + Math.random().toString(36).slice(2, 12)),
    messages: (stored && Array.isArray(stored.messages) ? stored.messages : []),
    pendingFiles: [],
    fileWarning: '',
    streamTimer: null,
    finalizeStream: null,
    config: {
      school_code: schoolCode,
      school_name: isDemoSchool ? 'ABC Public School' : 'School Helpdesk',
      assistant_name: isDemoSchool ? 'ABC Public School' : 'School Helpdesk',
      assistant_subtitle: '',
      logo_url: defaultFallbackLogo,
      primary_color: '#1B4BB8',
      widget_position: 'bottom-right',
      welcome_message: isDemoSchool
        ? 'Hi there! Welcome to ABC Public School, Irinjalakuda. How can we help you today? Feel free to ask about admissions, fees, timings, bus routes, or facilities.'
        : 'Hello! Welcome to our 24/7 school helpdesk. Ask us about admissions, fee structure, timings, transport, or school facilities.',
      suggested_questions: isDemoSchool
        ? [
            'Admission Information',
            'Fee Structure',
            'School Timings',
            'School Facilities',
            'Bus Routes & Transport',
            'Contact & Location',
          ]
        : [
            'Admission Information',
            'Fee Structure',
            'School Timings',
            'Facilities & Contact',
          ],
    },
  };

  function applyAttributeOverrides(cfg) {
    var next = Object.assign({}, cfg);
    if (attrOverrides.primary_color) { next.primary_color = attrOverrides.primary_color; }
    if (attrOverrides.widget_position) { next.widget_position = attrOverrides.widget_position; }
    if (attrOverrides.assistant_name) { next.assistant_name = attrOverrides.assistant_name; }
    if (attrOverrides.assistant_subtitle !== null && attrOverrides.assistant_subtitle !== undefined) {
      next.assistant_subtitle = attrOverrides.assistant_subtitle;
    }
    if (attrOverrides.logo_url) { next.logo_url = attrOverrides.logo_url; }
    if (attrOverrides.welcome_message) { next.welcome_message = attrOverrides.welcome_message; }
    if (attrOverrides.allow_file_uploads !== null && attrOverrides.allow_file_uploads !== undefined) {
      next.allow_file_uploads = !/^(false|0|no|off)$/i.test(String(attrOverrides.allow_file_uploads).trim());
    }
    return next;
  }

  state.config = applyAttributeOverrides(state.config);

  function parseHexRgb(hex) {
    var raw = String(hex || '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(raw)) {
      raw = raw[0] + raw[0] + raw[1] + raw[1] + raw[2] + raw[2];
    }
    if (!/^[0-9a-f]{6}$/i.test(raw)) {
      return { r: 27, g: 75, b: 184, hex: '#1B4BB8' };
    }
    return {
      r: parseInt(raw.slice(0, 2), 16),
      g: parseInt(raw.slice(2, 4), 16),
      b: parseInt(raw.slice(4, 6), 16),
      hex: '#' + raw.toUpperCase(),
    };
  }

  function shiftRgb(rgb, ratio) {
    var mix = function (ch) {
      if (ratio < 0) {
        return Math.max(0, Math.round(ch * (1 + ratio)));
      }
      return Math.min(255, Math.round(ch + (255 - ch) * ratio));
    };
    return 'rgb(' + mix(rgb.r) + ', ' + mix(rgb.g) + ', ' + mix(rgb.b) + ')';
  }

  function applyThemeColors(rootEl, primaryHex) {
    var rgb = parseHexRgb(primaryHex);
    rootEl.style.setProperty('--gj-primary', rgb.hex);
    rootEl.style.setProperty('--gj-primary-dark', shiftRgb(rgb, -0.22));
    rootEl.style.setProperty('--gj-primary-light', shiftRgb(rgb, 0.16));
    rootEl.style.setProperty('--gj-primary-soft', 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',0.09)');
    rootEl.style.setProperty('--gj-primary-ring', 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',0.42)');
    rootEl.style.setProperty('--gj-primary-focus', 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',0.14)');
    rootEl.style.setProperty('--gj-primary-shadow', 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',0.38)');
  }

  function resolveAssetUrl(url) {
    var trimmed = String(url || '').trim();
    if (!trimmed) {
      return defaultFallbackLogo;
    }
    if (/^(https?:)?\/\//i.test(trimmed) || trimmed.indexOf('data:') === 0) {
      return trimmed;
    }
    if (trimmed.charAt(0) === '/') {
      return apiBase + trimmed;
    }
    return apiBase + '/' + trimmed;
  }

  function createSvg(tag, attrs, children) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, attrs[k]);
      }
    }
    if (children) {
      children.forEach(function (child) {
        el.appendChild(child);
      });
    }
    return el;
  }

  function buildStyles() {
    return [
      ':host { all: initial; font-family: "DM Sans", "Plus Jakarta Sans", "Noto Sans Malayalam", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }',
      '.gj-root, .gj-root *, .gj-root *::before, .gj-root *::after, button, input, textarea { box-sizing: border-box; font-family: inherit; }',
      '.gj-launcher { position: fixed; right: 24px; bottom: 24px; z-index: 2147483000; transition: opacity .22s ease, transform .22s ease; }',
      '.gj-launcher.left { right: auto; left: 24px; }',
      '.gj-launcher.hidden { opacity: 0; pointer-events: none; transform: scale(.84) translateY(8px); }',
      '.gj-fab { position: relative; width: 58px; height: 58px; border-radius: 50%; border: 1px solid rgba(255,255,255,.22); background: linear-gradient(135deg, var(--gj-primary-dark, #163e99) 0%, var(--gj-primary, #1B4BB8) 55%, var(--gj-primary-light, #2b66df) 100%); color: #fff; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; box-shadow: inset 0 1px 1px rgba(255,255,255,.28), 0 12px 28px -6px var(--gj-primary-shadow, rgba(22,62,153,.44)), 0 4px 12px -2px rgba(15,23,42,.2); transition: transform .28s cubic-bezier(.34,1.56,.64,1), box-shadow .25s ease, filter .2s ease; outline: none; }',
      '.gj-fab-ring { position: absolute; inset: -3px; border-radius: 50%; border: 2px solid var(--gj-primary-ring, rgba(43,102,223,.45)); opacity: 0; transform: scale(.95); pointer-events: none; }',
      '.gj-fab:hover .gj-fab-ring { animation: gjRing 1.5s cubic-bezier(.22,1,.36,1) infinite; }',
      '.gj-fab:hover { transform: scale(1.08) translateY(-3px); filter: brightness(1.06); box-shadow: inset 0 1px 1px rgba(255,255,255,.35), 0 18px 34px -6px var(--gj-primary-shadow, rgba(27,75,184,.5)), 0 8px 18px -4px rgba(15,23,42,.22); }',
      '.gj-fab:active { transform: scale(.96); }',
      '.gj-fab svg { transition: transform .28s cubic-bezier(.34,1.56,.64,1); }',
      '.gj-fab:hover svg { transform: scale(1.06) rotate(-5deg); }',
      '.gj-fdot { transform-box: fill-box; transform-origin: center; }',
      '.gj-fab:hover .gj-fdot1 { animation: gjDw .9s ease-in-out infinite; }',
      '.gj-fab:hover .gj-fdot2 { animation: gjDw .9s ease-in-out .14s infinite; }',
      '.gj-fab:hover .gj-fdot3 { animation: gjDw .9s ease-in-out .28s infinite; }',
      '@keyframes gjDw { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-2.2px); } }',
      '@keyframes gjRing { 0% { opacity: .65; transform: scale(.98); } 100% { opacity: 0; transform: scale(1.34); } }',
      '.gj-tooltip { position: absolute; right: 74px; top: 50%; transform: translateY(-50%) translateX(8px); background: #0f172a; color: #f8fafc; font-size: 12.5px; font-weight: 500; padding: 7px 12px; border-radius: 999px; white-space: nowrap; pointer-events: none; opacity: 0; box-shadow: 0 10px 24px rgba(15,23,42,.22); transition: opacity .2s ease, transform .22s cubic-bezier(.22,1,.36,1); }',
      '.gj-launcher.left .gj-tooltip { right: auto; left: 74px; transform: translateY(-50%) translateX(-8px); }',
      '.gj-fab:hover .gj-tooltip, .gj-fab:focus-visible .gj-tooltip { opacity: 1; transform: translateY(-50%) translateX(0); }',
      '.gj-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,.2); backdrop-filter: blur(2px); opacity: 0; pointer-events: none; z-index: 2147483001; transition: opacity .26s ease; }',
      '.gj-backdrop.open { opacity: 1; pointer-events: auto; }',
      '.gj-sidebar { position: fixed; top: 14px; right: 14px; bottom: 14px; width: 396px; max-width: calc(100vw - 28px); height: calc(100vh - 28px); height: calc(100dvh - 28px); background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; box-shadow: 0 24px 48px -12px rgba(15,23,42,.22), 0 0 0 1px rgba(15,23,42,.04); z-index: 2147483002; display: flex; flex-direction: column; overflow: hidden; transform: translateX(calc(100% + 28px)); visibility: hidden; transition: transform .32s cubic-bezier(.22,1,.36,1), visibility .32s ease; }',
      '.gj-sidebar.left { right: auto; left: 14px; transform: translateX(calc(-100% - 28px)); }',
      '.gj-sidebar.open { transform: translateX(0); visibility: visible; }',
      '.gj-header { position: relative; z-index: 5; flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 14px; background: linear-gradient(135deg, var(--gj-primary-dark, #163e99) 0%, var(--gj-primary, #1B4BB8) 55%, var(--gj-primary-light, #2b66df) 100%); color: #fff; border-top-left-radius: 20px; border-top-right-radius: 20px; overflow: visible; }',
      '.gj-brand { display: flex; align-items: center; gap: 10px; min-width: 0; }',
      '.gj-logo { width: 36px; height: 36px; border-radius: 50%; background: #fff; padding: 3px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 2px 8px rgba(15,23,42,.16); }',
      '.gj-logo img { width: 100%; height: 100%; object-fit: contain; border-radius: 50%; }',
      '.gj-title { font-size: 15.5px; font-weight: 700; letter-spacing: -.025em; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.gj-subtitle { margin-top: 2px; font-size: 11.75px; font-weight: 400; letter-spacing: -.01em; color: rgba(255,255,255,.85); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.gj-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }',
      '.gj-icon-btn { position: relative; width: 32px; height: 32px; border-radius: 50%; border: none; background: transparent; color: rgba(255,255,255,.92); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: background-color .16s ease, color .16s ease; }',
      '.gj-icon-btn:hover { background: rgba(255,255,255,.16); color: #fff; }',
      '.gj-ntip { position: absolute; top: calc(100% + 8px); right: 0; background: #0f172a; color: #f8fafc; font-size: 11.5px; font-weight: 500; padding: 5px 10px; border-radius: 7px; white-space: nowrap; pointer-events: none; opacity: 0; transform: translateY(-3px); box-shadow: 0 8px 20px rgba(15,23,42,.24); transition: opacity .16s ease, transform .16s ease; z-index: 20; }',
      '.gj-icon-btn:hover .gj-ntip, .gj-icon-btn:focus-visible .gj-ntip { opacity: 1; transform: translateY(0); }',
      '.gj-footer { flex-shrink: 0; background: #fff; border-top: 1px solid #e2e8f0; padding: 9px 14px 10px; }',
      '.gj-qstrip { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 9px; }',
      '.gj-qpill { background: #f8fafc; border: 1px solid #e2e8f0; color: #334155; font-size: 11.75px; font-weight: 500; letter-spacing: -.01em; line-height: 1.25; padding: 5px 10px; border-radius: 999px; cursor: pointer; white-space: nowrap; transition: all .15s ease; }',
      '.gj-qpill:hover:not(:disabled) { background: var(--gj-primary-soft, #eff6ff); border-color: var(--gj-primary, #1B4BB8); color: var(--gj-primary, #1B4BB8); transform: translateY(-1px); }',
      '.gj-qpill:disabled { opacity: .55; cursor: not-allowed; }',
      '.gj-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 16px 16px 18px; background: #f8fafc; scroll-behavior: smooth; }',
      '.gj-msgs { display: flex; flex-direction: column; gap: 13px; }',
      '.gj-row { display: flex; align-items: flex-end; gap: 8px; width: 100%; animation: gjMsgIn .22s cubic-bezier(.22,1,.36,1) both; }',
      '.gj-bav { width: 26px; height: 26px; border-radius: 50%; background: #fff; border: 1px solid #e2e8f0; padding: 2px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 1px 3px rgba(15,23,42,.06); }',
      '.gj-bav img { width: 100%; height: 100%; object-fit: contain; border-radius: 50%; }',
      '.gj-bav span { font-size: 9px; font-weight: 700; color: var(--gj-primary, #1B4BB8); }',
      '@keyframes gjMsgIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }',
      '.gj-row.user { justify-content: flex-end; }',
      '.gj-row.assistant { justify-content: flex-start; }',
      '.gj-bubble { max-width: 82%; padding: 11px 14px; border-radius: 16px; font-size: 13.75px; line-height: 1.58; word-break: break-word; }',
      '.gj-bubble.user { background: linear-gradient(135deg, var(--gj-primary-dark, #163e99) 0%, var(--gj-primary, #1B4BB8) 55%, var(--gj-primary-light, #2b66df) 100%); color: #fff; border-bottom-right-radius: 4px; box-shadow: 0 4px 12px var(--gj-primary-shadow, rgba(27,75,184,.22)); }',
      '.gj-bubble.ai { background: #fff; color: #0f172a; border: 1px solid #e2e8f0; border-bottom-left-radius: 4px; }',
      '.gj-bubble.err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; border-bottom-left-radius: 4px; }',
      '.gj-ufiles { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }',
      '.gj-ufile { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 500; color: #fff; background: rgba(255,255,255,.18); border: 1px solid rgba(255,255,255,.28); padding: 3px 8px; border-radius: 7px; }',
      '.gj-bubble p { margin: 0; }',
      '.gj-bubble p + p { margin-top: 5px; }',
      '.gj-bullet { display: flex; gap: 7px; margin-top: 4px; }',
      '.gj-bdot { color: var(--gj-primary, #1B4BB8); font-weight: 700; }',
      '.gj-sources { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; padding-top: 8px; border-top: 1px solid #f1f5f9; }',
      '.gj-src-pill { font-size: 11px; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; padding: 2px 8px; border-radius: 6px; }',
      '.gj-retry { margin-top: 8px; background: #fff; border: 1px solid #fca5a5; color: #b91c1c; font-size: 12px; font-weight: 600; padding: 5px 10px; border-radius: 8px; cursor: pointer; }',
      '.gj-typing { display: inline-flex; align-items: center; gap: 5px; padding: 13px 16px; }',
      '.gj-tdot { width: 7px; height: 7px; border-radius: 50%; background: #94a3b8; animation: gjTd 1.25s infinite ease-in-out; }',
      '.gj-tdot:nth-child(2) { animation-delay: .16s; }',
      '.gj-tdot:nth-child(3) { animation-delay: .32s; }',
      '@keyframes gjTd { 0%,75%,100% { transform: translateY(0) scale(.9); opacity: .4; } 38% { transform: translateY(-4px) scale(1.08); opacity: 1; } }',
      '.gj-stream-cursor { display: inline-block; width: 2px; height: 14px; margin-left: 2px; vertical-align: -2px; border-radius: 1px; background: var(--gj-primary, #1B4BB8); animation: gjBlink .75s step-end infinite; }',
      '@keyframes gjBlink { 0%,100% { opacity: 1; } 50% { opacity: 0; } }',
      '.gj-pfiles { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }',
      '.gj-fchip { display: inline-flex; align-items: center; gap: 6px; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; font-size: 12px; font-weight: 500; padding: 4px 8px; border-radius: 8px; }',
      '.gj-fname { max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.gj-frem { border: none; background: transparent; color: #475569; font-size: 15px; cursor: pointer; padding: 0 2px; line-height: 1; }',
      '.gj-fwarn { font-size: 11.5px; color: #b91c1c; margin-bottom: 6px; }',
      '.gj-input-box { display: flex; align-items: flex-end; gap: 6px; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 6px; }',
      '.gj-input-box:focus-within { background: #fff; border-color: var(--gj-primary, #1B4BB8); box-shadow: 0 0 0 3px var(--gj-primary-focus, rgba(27,75,184,.12)); }',
      '.gj-attach { width: 34px; height: 36px; flex-shrink: 0; border: none; border-radius: 10px; background: transparent; color: #64748b; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }',
      '.gj-attach:hover:not(:disabled) { background: #e2e8f0; color: var(--gj-primary, #1B4BB8); }',
      '.gj-attach:disabled { opacity: .45; cursor: not-allowed; }',
      '.gj-textarea { flex: 1 1 auto; border: none; background: transparent; resize: none; outline: none; font-size: 13.75px; line-height: 1.45; color: #0f172a; max-height: 110px; padding: 6px 2px; }',
      '.gj-send { width: 36px; height: 36px; flex-shrink: 0; border: none; border-radius: 12px; background: linear-gradient(135deg, var(--gj-primary-dark, #163e99) 0%, var(--gj-primary, #1B4BB8) 55%, var(--gj-primary-light, #2b66df) 100%); color: #fff; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }',
      '.gj-send:disabled { background: #cbd5e1; cursor: not-allowed; }',
      '.gj-powered { flex-shrink: 0; background: #fff; padding: 5px 12px 7px; text-align: center; font-size: 10.5px; color: #94a3b8; }',
      '@media (max-width: 640px) { .gj-launcher { right: 16px; bottom: 16px; } .gj-launcher.left { right: auto; left: 16px; } .gj-tooltip { display: none; } .gj-qstrip { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; } .gj-qstrip::-webkit-scrollbar { display: none; } .gj-sidebar { top: 0; right: 0; bottom: 0; width: 100vw; max-width: 100vw; height: 100dvh; border-radius: 0; border: none; transform: translateX(100%); } .gj-sidebar.left { left: 0; right: 0; transform: translateX(-100%); } .gj-header { border-top-left-radius: 0; border-top-right-radius: 0; } }'
    ].join('\n');
  }

  function initWidget() {
    var host = document.createElement('div');
    host.id = 'gj-school-ai-widget-host';
    document.body.appendChild(host);

    var shadow = host.attachShadow({ mode: 'open' });
    var style = document.createElement('style');
    style.textContent = buildStyles();
    shadow.appendChild(style);

    var root = document.createElement('div');
    root.className = 'gj-root';
    shadow.appendChild(root);

    // Launcher Button
    var launcher = document.createElement('div');
    launcher.className = 'gj-launcher';

    var fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'gj-fab';
    fab.setAttribute('aria-label', 'Chat with us');

    var ring = document.createElement('span');
    ring.className = 'gj-fab-ring';
    fab.appendChild(ring);

    var tooltip = document.createElement('span');
    tooltip.className = 'gj-tooltip';
    tooltip.textContent = 'Chat with us';
    fab.appendChild(tooltip);

    fab.appendChild(
      createSvg('svg', { width: '28', height: '28', viewBox: '0 0 28 28', fill: 'none' }, [
        createSvg('path', {
          d: 'M14 4.4C8.65 4.4 4.3 8.42 4.3 13.36C4.3 15.72 5.29 17.87 6.91 19.47L6.12 23.15L9.92 21.54C11.18 22.03 12.56 22.32 14 22.32C19.35 22.32 23.7 18.3 23.7 13.36C23.7 8.42 19.35 4.4 14 4.4Z',
          fill: 'rgba(255,255,255,0.16)',
          stroke: '#FFFFFF',
          'stroke-width': '1.9',
          'stroke-linejoin': 'round',
        }),
        createSvg('circle', { class: 'gj-fdot gj-fdot1', cx: '10.2', cy: '13.4', r: '1.35', fill: '#FFFFFF' }),
        createSvg('circle', { class: 'gj-fdot gj-fdot2', cx: '14', cy: '13.4', r: '1.35', fill: '#FFFFFF' }),
        createSvg('circle', { class: 'gj-fdot gj-fdot3', cx: '17.8', cy: '13.4', r: '1.35', fill: '#FFFFFF' }),
      ])
    );
    launcher.appendChild(fab);
    root.appendChild(launcher);

    // Backdrop & Sidebar
    var backdrop = document.createElement('div');
    backdrop.className = 'gj-backdrop';
    root.appendChild(backdrop);

    var sidebar = document.createElement('aside');
    sidebar.className = 'gj-sidebar';
    sidebar.setAttribute('role', 'dialog');
    sidebar.setAttribute('aria-modal', 'true');
    root.appendChild(sidebar);

    // Compact Curved Header
    var header = document.createElement('header');
    header.className = 'gj-header';

    var brand = document.createElement('div');
    brand.className = 'gj-brand';
    var logoBox = document.createElement('div');
    logoBox.className = 'gj-logo';
    var headerText = document.createElement('div');
    var titleEl = document.createElement('div');
    titleEl.className = 'gj-title';
    var subtitleEl = document.createElement('div');
    subtitleEl.className = 'gj-subtitle';
    headerText.appendChild(titleEl);
    headerText.appendChild(subtitleEl);
    brand.appendChild(logoBox);
    brand.appendChild(headerText);

    var actions = document.createElement('div');
    actions.className = 'gj-actions';

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'gj-icon-btn';
    resetBtn.setAttribute('aria-label', 'New conversation');
    resetBtn.appendChild(
      createSvg('svg', { width: '17', height: '17', viewBox: '0 0 20 20', fill: 'none' }, [
        createSvg('path', {
          d: 'M11 3.5H5.5C4.4 3.5 3.5 4.4 3.5 5.5V14.5C3.5 15.6 4.4 16.5 5.5 16.5H14.5C15.6 16.5 16.5 15.6 16.5 14.5V9',
          stroke: 'currentColor',
          'stroke-width': '1.7',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
        createSvg('path', {
          d: 'M15.3 2.9C15.9 2.3 16.9 2.3 17.5 2.9C18.1 3.5 18.1 4.5 17.5 5.1L10.3 12.3L7.5 13L8.2 10.2L15.3 2.9Z',
          stroke: 'currentColor',
          'stroke-width': '1.6',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      ])
    );
    var resetTip = document.createElement('span');
    resetTip.className = 'gj-ntip';
    resetTip.textContent = 'New conversation';
    resetBtn.appendChild(resetTip);

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'gj-icon-btn';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.appendChild(
      createSvg('svg', { width: '17', height: '17', viewBox: '0 0 20 20', fill: 'none' }, [
        createSvg('path', {
          d: 'M5 5L15 15M15 5L5 15',
          stroke: 'currentColor',
          'stroke-width': '1.85',
          'stroke-linecap': 'round',
        }),
      ])
    );

    actions.appendChild(resetBtn);
    actions.appendChild(closeBtn);
    header.appendChild(brand);
    header.appendChild(actions);
    sidebar.appendChild(header);

    var scrollArea = document.createElement('div');
    scrollArea.className = 'gj-scroll';
    sidebar.appendChild(scrollArea);

    var footer = document.createElement('div');
    footer.className = 'gj-footer';
    var quickStrip = document.createElement('div');
    quickStrip.className = 'gj-qstrip';
    var pendingBox = document.createElement('div');
    pendingBox.className = 'gj-pfiles';
    pendingBox.style.display = 'none';
    var warnEl = document.createElement('div');
    warnEl.className = 'gj-fwarn';
    warnEl.style.display = 'none';

    var inputBox = document.createElement('div');
    inputBox.className = 'gj-input-box';

    var fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.accept = '.pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp';
    fileInput.style.display = 'none';

    var attachBtn = document.createElement('button');
    attachBtn.type = 'button';
    attachBtn.className = 'gj-attach';
    attachBtn.title = 'Attach PDF, DOCX, TXT, or image';
    attachBtn.setAttribute('aria-label', 'Attach files');
    attachBtn.appendChild(
      createSvg('svg', { width: '18', height: '18', viewBox: '0 0 20 20', fill: 'none' }, [
        createSvg('path', {
          d: 'M14.5 9.5L8.6 15.4C7.2 16.8 4.9 16.8 3.5 15.4C2.1 14 2.1 11.7 3.5 10.3L10.6 3.2C11.5 2.3 13 2.3 13.9 3.2C14.8 4.1 14.8 5.6 13.9 6.5L7.3 13.1C6.8 13.6 6.1 13.6 5.6 13.1C5.1 12.6 5.1 11.9 5.6 11.4L11.2 5.8',
          stroke: 'currentColor',
          'stroke-width': '1.65',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      ])
    );

    var textarea = document.createElement('textarea');
    textarea.className = 'gj-textarea';
    textarea.rows = 1;
    textarea.maxLength = 1000;
    textarea.placeholder = 'Ask a question about the school…';

    var sendBtn = document.createElement('button');
    sendBtn.type = 'button';
    sendBtn.className = 'gj-send';
    sendBtn.disabled = true;
    sendBtn.setAttribute('aria-label', 'Send message');
    sendBtn.appendChild(
      createSvg('svg', { width: '18', height: '18', viewBox: '0 0 20 20', fill: 'none' }, [
        createSvg('path', {
          d: 'M4 10H16M16 10L11 5M16 10L11 15',
          stroke: 'currentColor',
          'stroke-width': '2',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      ])
    );

    inputBox.appendChild(fileInput);
    inputBox.appendChild(attachBtn);
    inputBox.appendChild(textarea);
    inputBox.appendChild(sendBtn);

    footer.appendChild(quickStrip);
    footer.appendChild(pendingBox);
    footer.appendChild(warnEl);
    footer.appendChild(inputBox);
    sidebar.appendChild(footer);

    var powered = document.createElement('div');
    powered.className = 'gj-powered';
    powered.textContent = 'Powered by GJ Infotech';
    sidebar.appendChild(powered);

    function renderQuickStrip() {
      quickStrip.innerHTML = '';
      var qs = (state.config && state.config.suggested_questions) || [];
      if (!qs.length) {
        quickStrip.style.display = 'none';
        return;
      }
      quickStrip.style.display = 'flex';
      qs.forEach(function (q) {
        var pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'gj-qpill';
        pill.textContent = q;
        pill.disabled = state.isLoading;
        pill.addEventListener('click', function () {
          sendQuery(q, []);
        });
        quickStrip.appendChild(pill);
      });
    }

    function applyConfig() {
      var cfg = state.config;
      applyThemeColors(root, cfg.primary_color || '#1B4BB8');
      titleEl.textContent = cfg.assistant_name || cfg.school_name || 'School Helpdesk';
      subtitleEl.textContent = cfg.assistant_subtitle || '';
      subtitleEl.style.display = cfg.assistant_subtitle ? 'block' : 'none';
      var isLeft = cfg.widget_position === 'bottom-left';
      launcher.classList.toggle('left', isLeft);
      sidebar.classList.toggle('left', isLeft);

      logoBox.innerHTML = '';
      var img = document.createElement('img');
      img.src = resolveAssetUrl(cfg.logo_url);
      img.alt = (cfg.assistant_name || cfg.school_name || 'School') + ' Logo';
      img.referrerPolicy = 'no-referrer';
      img.onerror = function () {
        img.onerror = null;
        img.src = defaultFallbackLogo;
      };
      logoBox.appendChild(img);
      var uploadsAllowed = cfg.allow_file_uploads !== false;
      attachBtn.style.display = uploadsAllowed ? 'inline-flex' : 'none';
      if (!uploadsAllowed && state.pendingFiles.length) {
        state.pendingFiles = [];
        renderPendingFiles();
        updateInputState();
      }
      renderQuickStrip();
    }

    function renderPendingFiles() {
      pendingBox.innerHTML = '';
      warnEl.style.display = state.fileWarning ? 'block' : 'none';
      warnEl.textContent = state.fileWarning;

      if (state.pendingFiles.length === 0) {
        pendingBox.style.display = 'none';
        return;
      }

      pendingBox.style.display = 'flex';
      state.pendingFiles.forEach(function (file, idx) {
        var chip = document.createElement('div');
        chip.className = 'gj-fchip';
        var name = document.createElement('span');
        name.className = 'gj-fname';
        name.textContent = file.name;
        var rem = document.createElement('button');
        rem.type = 'button';
        rem.className = 'gj-frem';
        rem.textContent = '×';
        rem.addEventListener('click', function () {
          state.pendingFiles.splice(idx, 1);
          state.fileWarning = '';
          renderPendingFiles();
          updateInputState();
        });
        chip.appendChild(name);
        chip.appendChild(rem);
        pendingBox.appendChild(chip);
      });
    }

    function appendInlineSegments(parent, text) {
      var regex = /(https?:\/\/[^\s]+)/g;
      var lastIndex = 0;
      var match;
      while ((match = regex.exec(text)) !== null) {
        if (match.index > lastIndex) {
          parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
        }
        var a = document.createElement('a');
        a.href = match[0];
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.style.color = 'inherit';
        a.style.textDecoration = 'underline';
        a.textContent = match[0];
        parent.appendChild(a);
        lastIndex = regex.lastIndex;
      }
      if (lastIndex < text.length) {
        parent.appendChild(document.createTextNode(text.slice(lastIndex)));
      }
    }

    function appendFormattedText(container, text, showCursor) {
      var lines = String(text).split(/\r?\n/);
      var lastTarget = null;
      lines.forEach(function (line) {
        var trimmed = line.trim();
        if (trimmed === '') {
          var gap = document.createElement('div');
          gap.style.height = '6px';
          container.appendChild(gap);
          return;
        }
        if (/^[•\-*]\s+/.test(trimmed)) {
          var row = document.createElement('div');
          row.className = 'gj-bullet';
          var dot = document.createElement('span');
          dot.className = 'gj-bdot';
          dot.textContent = '•';
          var body = document.createElement('span');
          appendInlineSegments(body, trimmed.replace(/^[•\-*]\s+/, ''));
          row.appendChild(dot);
          row.appendChild(body);
          container.appendChild(row);
          lastTarget = body;
        } else {
          var p = document.createElement('p');
          appendInlineSegments(p, line);
          container.appendChild(p);
          lastTarget = p;
        }
      });
      if (showCursor && lastTarget) {
        var cur = document.createElement('span');
        cur.className = 'gj-stream-cursor';
        cur.setAttribute('aria-hidden', 'true');
        lastTarget.appendChild(cur);
      }
    }

    function createBotAvatar() {
      var av = document.createElement('div');
      av.className = 'gj-bav';
      var img = document.createElement('img');
      img.src = apiBase + '/assets/gj-chatbot-logo.svg?v=3';
      img.alt = '';
      av.appendChild(img);
      return av;
    }

    function renderMessages() {
      scrollArea.innerHTML = '';

      var list = document.createElement('div');
      list.className = 'gj-msgs';

      var wrow = document.createElement('div');
      wrow.className = 'gj-row assistant';
      wrow.appendChild(createBotAvatar());
      var wbubble = document.createElement('div');
      wbubble.className = 'gj-bubble ai';
      var wp = document.createElement('p');
      wp.textContent = state.config.welcome_message;
      wbubble.appendChild(wp);
      wrow.appendChild(wbubble);
      list.appendChild(wrow);

      state.messages.forEach(function (m) {
        var row = document.createElement('div');
        row.className = 'gj-row ' + m.role;
        if (m.role === 'assistant') {
          row.appendChild(createBotAvatar());
        }
        var bubble = document.createElement('div');
        bubble.className = 'gj-bubble ' + (m.isError ? 'err' : m.role === 'user' ? 'user' : 'ai');
        if (m.isStreaming) {
          bubble.setAttribute('data-stream-bubble', '1');
        }

        if (m.attachments && m.attachments.length) {
          var ufiles = document.createElement('div');
          ufiles.className = 'gj-ufiles';
          m.attachments.forEach(function (fn) {
            var pill = document.createElement('span');
            pill.className = 'gj-ufile';
            pill.textContent = fn;
            ufiles.appendChild(pill);
          });
          bubble.appendChild(ufiles);
        }

        appendFormattedText(bubble, m.content, Boolean(m.isStreaming));

        if (m.sources && m.sources.length) {
          var srcs = document.createElement('div');
          srcs.className = 'gj-sources';
          m.sources.forEach(function (s) {
            var pill = document.createElement('span');
            pill.className = 'gj-src-pill';
            pill.textContent = s;
            srcs.appendChild(pill);
          });
          bubble.appendChild(srcs);
        }

        if (m.isError && m.retryPayload) {
          var rbtn = document.createElement('button');
          rbtn.type = 'button';
          rbtn.className = 'gj-retry';
          rbtn.textContent = 'Retry request';
          rbtn.addEventListener('click', function () {
            state.messages = state.messages.filter(function (x) { return !x.isError; });
            sendQuery(m.retryPayload.text, m.retryPayload.files, true);
          });
          bubble.appendChild(rbtn);
        }

        row.appendChild(bubble);
        list.appendChild(row);
      });

      if (state.isLoading) {
        var trow = document.createElement('div');
        trow.className = 'gj-row assistant';
        trow.appendChild(createBotAvatar());
        var tbubble = document.createElement('div');
        tbubble.className = 'gj-bubble ai gj-typing';
        tbubble.innerHTML = '<span class="gj-tdot"></span><span class="gj-tdot"></span><span class="gj-tdot"></span>';
        trow.appendChild(tbubble);
        list.appendChild(trow);
      }

      scrollArea.appendChild(list);
      scrollArea.scrollTop = scrollArea.scrollHeight;
    }

    function setOpen(open) {
      state.isOpen = open;
      launcher.classList.toggle('hidden', open);
      backdrop.classList.toggle('open', open);
      sidebar.classList.toggle('open', open);
      if (open) {
        setTimeout(function () { textarea.focus(); }, 200);
      }
    }

    function updateInputState() {
      textarea.disabled = state.isLoading;
      attachBtn.disabled = state.isLoading || state.pendingFiles.length >= 3;
      sendBtn.disabled =
        state.isLoading ||
        (textarea.value.trim().length === 0 && state.pendingFiles.length === 0);
      var pills = quickStrip.querySelectorAll('.gj-qpill');
      for (var p = 0; p < pills.length; p++) {
        pills[p].disabled = state.isLoading;
      }
    }

    function stopStreamTimer() {
      if (state.streamTimer) {
        clearInterval(state.streamTimer);
        state.streamTimer = null;
      }
    }

    function flushActiveStream() {
      if (typeof state.finalizeStream === 'function') {
        var fn = state.finalizeStream;
        state.finalizeStream = null;
        fn();
      } else {
        stopStreamTimer();
      }
    }

    function streamAssistantReply(fullText, sources) {
      flushActiveStream();
      var text = String(fullText || '');
      var tokens = text.match(/\S+\s*/g) || [text];
      if (tokens.length <= 2) {
        state.messages.push({
          role: 'assistant',
          content: text,
          sources: sources || [],
        });
        saveStoredSession(state.sessionId, state.messages);
        renderMessages();
        return;
      }

      var step = Math.max(1, Math.ceil(tokens.length / 42));
      var cursor = Math.min(tokens.length, step);
      var msg = {
        role: 'assistant',
        content: tokens.slice(0, cursor).join(''),
        sources: [],
        isStreaming: true,
      };
      state.messages.push(msg);
      renderMessages();

      var activeBubble = scrollArea.querySelector('[data-stream-bubble="1"]');
      var finish = function () {
        stopStreamTimer();
        state.finalizeStream = null;
        msg.content = text;
        msg.sources = sources || [];
        msg.isStreaming = false;
        saveStoredSession(state.sessionId, state.messages);
        renderMessages();
      };
      state.finalizeStream = finish;

      state.streamTimer = setInterval(function () {
        cursor = Math.min(tokens.length, cursor + step);
        if (cursor >= tokens.length) {
          finish();
          return;
        }
        msg.content = tokens.slice(0, cursor).join('');
        if (activeBubble) {
          activeBubble.innerHTML = '';
          appendFormattedText(activeBubble, msg.content, true);
          scrollArea.scrollTop = scrollArea.scrollHeight;
        } else {
          renderMessages();
        }
      }, 22);
    }

    function sendQuery(text, files, skipUserAppend) {
      var trimmed = String(text || '').trim();
      var attached = Array.isArray(files) ? files : [];
      if ((!trimmed && attached.length === 0) || state.isLoading) {
        return;
      }

      flushActiveStream();

      var history = state.messages
        .filter(function (m) { return !m.isError; })
        .slice(-4)
        .map(function (m) { return { role: m.role, content: m.content }; });

      if (!skipUserAppend) {
        state.messages.push({
          role: 'user',
          content: trimmed || 'Please review the attached file(s).',
          attachments: attached.map(function (f) { return f.name; }),
        });
        saveStoredSession(state.sessionId, state.messages);
      }
      state.isLoading = true;
      updateInputState();
      renderMessages();

      var chatUrl = apiBase + '/api/chat?school=' + encodeURIComponent(schoolCode);
      var reqPromise;
      if (attached.length > 0) {
        var fd = new FormData();
        fd.append('school_code', schoolCode);
        fd.append('message', trimmed);
        fd.append('session_id', state.sessionId);
        fd.append('history', JSON.stringify(history));
        attached.forEach(function (f) { fd.append('files[]', f); });
        reqPromise = fetch(chatUrl, {
          method: 'POST',
          headers: { 'X-School-Code': schoolCode },
          body: fd,
        });
      } else {
        reqPromise = fetch(chatUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-School-Code': schoolCode,
          },
          body: JSON.stringify({
            school_code: schoolCode,
            message: trimmed,
            session_id: state.sessionId,
            history: history,
          }),
        });
      }

      var streamedOk = false;
      reqPromise
        .then(function (r) {
          return r.text().then(function (rawText) {
            try {
              return JSON.parse(rawText);
            } catch (_) {
              throw new Error('Server returned an unexpected response (HTTP ' + r.status + ').');
            }
          });
        })
        .then(function (json) {
          if (!json || !json.success || !json.data) {
            throw new Error((json && json.error && json.error.message) || 'Request failed');
          }
          state.sessionId = json.data.session_id || state.sessionId;
          saveStoredSession(state.sessionId, state.messages);
          state.isLoading = false;
          updateInputState();
          streamAssistantReply(json.data.reply, json.data.sources || []);
          streamedOk = true;
        })
        .catch(function (err) {
          state.messages.push({
            role: 'assistant',
            content: (err && err.message) || 'Unable to reach the school assistant server right now. Please try again.',
            isError: true,
            retryPayload: { text: trimmed, files: attached },
          });
        })
        .finally(function () {
          if (!streamedOk) {
            state.isLoading = false;
            updateInputState();
            renderMessages();
          }
        });
    }

    function triggerSendFromInput() {
      var msg = textarea.value.trim();
      var files = state.pendingFiles.slice();
      if ((msg || files.length > 0) && !state.isLoading) {
        textarea.value = '';
        textarea.style.height = 'auto';
        state.pendingFiles = [];
        state.fileWarning = '';
        renderPendingFiles();
        sendQuery(msg, files);
      }
    }

    attachBtn.addEventListener('click', function () {
      fileInput.click();
    });

    fileInput.addEventListener('change', function () {
      var picked = Array.prototype.slice.call(fileInput.files || []);
      fileInput.value = '';
      state.fileWarning = '';
      picked.forEach(function (f) {
        if (state.pendingFiles.length >= 3) {
          state.fileWarning = 'Maximum 3 files per message.';
          return;
        }
        if (f.size > 10 * 1024 * 1024) {
          state.fileWarning = '"' + f.name + '" exceeds the 10 MB limit.';
          return;
        }
        state.pendingFiles.push(f);
      });
      renderPendingFiles();
      updateInputState();
    });

    fab.addEventListener('click', function () { setOpen(true); });
    closeBtn.addEventListener('click', function () { setOpen(false); });
    backdrop.addEventListener('click', function () { setOpen(false); });
    resetBtn.addEventListener('click', function () {
      stopStreamTimer();
      state.finalizeStream = null;
      state.messages = [];
      state.sessionId = 'sess_' + Math.random().toString(36).slice(2, 12);
      clearStoredSession();
      renderMessages();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.isOpen) {
        setOpen(false);
      }
    });

    textarea.addEventListener('input', function () {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 110) + 'px';
      updateInputState();
    });

    textarea.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        triggerSendFromInput();
      }
    });

    sendBtn.addEventListener('click', triggerSendFromInput);

    applyConfig();
    renderMessages();

    fetch(apiBase + '/api/widget/config?school=' + encodeURIComponent(schoolCode), {
      headers: { 'X-School-Code': schoolCode },
    })
      .then(function (r) { return r.json(); })
      .then(function (json) {
        if (json && json.success && json.data) {
          state.config = applyAttributeOverrides(json.data);
          applyConfig();
          renderMessages();
        } else if (json && json.error && window.console && console.warn) {
          console.warn('[GJ School AI Widget]', schoolCode + ':', json.error.message || 'Config load failed');
        }
      })
      .catch(function () {
        // Keep safe defaults
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWidget);
  } else {
    initWidget();
  }
})();
