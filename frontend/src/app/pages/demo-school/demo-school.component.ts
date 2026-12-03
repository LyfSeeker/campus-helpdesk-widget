import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GjSchoolWidgetComponent } from '../../widget/gj-school-widget.component';
import {
  AdmissionPlanResult,
  NoticeSummaryResult,
  SmartSearchResult,
  SmartSiteService,
} from '../../services/smart-site.service';

@Component({
  selector: 'app-demo-school',
  standalone: true,
  imports: [CommonModule, FormsModule, GjSchoolWidgetComponent],
  template: `
    <div class="school-page">
      <!-- Top Info Strip -->
      <div class="top-strip">
        <div class="container top-strip-inner">
          <span>CBSE Affiliation No: 930012 • Irinjalakuda, Thrissur, Kerala</span>
          <span>Admissions Open 2026–27 • +91 480 282 5678</span>
        </div>
      </div>

      <!-- School Navbar -->
      <header class="site-header">
        <div class="container nav-inner">
          <div class="school-brand">
            <img
              src="/assets/abc-school-logo.svg"
              alt="ABC Public School Crest"
              class="school-crest-img"
            />
            <div>
              <div class="school-name">ABC Public School</div>
              <div class="school-loc">Irinjalakuda, Thrissur, Kerala</div>
            </div>
          </div>

          <nav class="nav-links" aria-label="Main Navigation">
            <a href="#about">About</a>
            <a href="#smart-search">Smart Search</a>
            <a href="#admissions">Admissions</a>
            <a href="#smart-tools">Parent Tools</a>
            <a href="#facilities">Facilities</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
      </header>

      <!-- Hero Section with AI Smart Search -->
      <section id="about" class="hero">
        <div class="container hero-grid">
          <div>
            <span class="hero-pill">Nurturing Excellence in Thrissur Since 2004</span>
            <h1>Empowering Young Minds in the Heart of Irinjalakuda</h1>
            <p>
              ABC Public School offers holistic CBSE education from Kindergarten to Senior Secondary
              on Koodalmanikyam Road, Irinjalakuda, Thrissur, Kerala — combining modern STEM labs,
              cultural heritage, and personalized learning.
            </p>

            <!-- AI Smart Search Bar -->
            <div id="smart-search" class="smart-search-box">
              <form class="search-form" (ngSubmit)="runSmartSearch()">
                <svg viewBox="0 0 20 20" fill="none" class="search-ico" aria-hidden="true">
                  <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.8" />
                  <path d="M13.6 13.6L17.5 17.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                </svg>
                <input
                  type="text"
                  class="search-input"
                  name="searchQuery"
                  maxlength="400"
                  placeholder="Smart Search: ask anything (e.g. Class 5 fees, Chalakudy bus, documents)..."
                  [(ngModel)]="searchQuery"
                />
                <button
                  type="submit"
                  class="search-btn"
                  [disabled]="isSearching() || !searchQuery.trim()"
                >
                  {{ isSearching() ? 'Searching…' : 'Search' }}
                </button>
              </form>

              <div class="search-chips">
                <span>Try:</span>
                @for (sample of sampleSearches; track sample) {
                  <button type="button" class="sample-chip" (click)="triggerSampleSearch(sample)">
                    {{ sample }}
                  </button>
                }
              </div>

              @if (searchError()) {
                <div class="search-result-card search-err">
                  {{ searchError() }}
                </div>
              }

              @if (searchResult(); as res) {
                <div class="search-result-card">
                  <div class="res-head">
                    <div>
                      <span class="res-badge">{{ res.found ? 'Instant Answer' : 'Support Desk' }}</span>
                      <h4>{{ res.headline }}</h4>
                    </div>
                    <button type="button" class="res-close" aria-label="Close search result" (click)="clearSearch()">
                      ×
                    </button>
                  </div>

                  <p class="res-summary">{{ res.summary }}</p>

                  @if (res.highlights.length > 0) {
                    <ul class="res-list">
                      @for (item of res.highlights; track item) {
                        <li>{{ item }}</li>
                      }
                    </ul>
                  }

                  <div class="res-footer">
                    <div class="res-sources">
                      @for (src of res.sources; track src) {
                        <span class="res-src-pill">{{ src }}</span>
                      }
                    </div>
                    <div class="res-links">
                      @for (link of res.related_links; track link.anchor + link.label) {
                        <a [href]="link.anchor" class="res-anchor">{{ link.label }} →</a>
                      }
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>

          <div class="hero-card">
            <div class="hero-card-head">
              <img src="/assets/abc-school-logo.svg" alt="ABC Crest" class="mini-crest" />
              <div>
                <h3>Irinjalakuda Campus Snapshot</h3>
                <span>Koodalmanikyam Road • 680121</span>
              </div>
            </div>
            <ul>
              <li><strong>School Timings:</strong> 8:45 AM – 3:15 PM (Mon–Fri)</li>
              <li><strong>Kindergarten:</strong> 9:00 AM – 12:45 PM</li>
              <li><strong>Bus Routes:</strong> 14 buses across Irinjalakuda, Chalakudy, Kodungallur &amp; Thrissur</li>
              <li><strong>Office Hours:</strong> 8:30 AM – 4:00 PM (Mon–Sat)</li>
            </ul>
            <div class="hero-actions" style="margin-top: 18px;">
              <a href="#smart-tools" class="btn-primary">Open Parent AI Tools</a>
              <a href="#facilities" class="btn-secondary">Campus Facilities</a>
            </div>
          </div>
        </div>
      </section>

      <!-- Facilities & Academics Section -->
      <section id="facilities" class="section">
        <div class="container">
          <h2 class="section-title">Academics &amp; Campus Facilities</h2>
          <div class="cards-grid">
            <article class="info-card" id="admissions">
              <h3>Admissions 2026–27</h3>
              <p>
                Applications open in January for Nursery to Class IX and Class XI. Submit birth
                certificate, TC (Class II+), report card, and passport photos at our Irinjalakuda
                campus office.
              </p>
            </article>
            <article class="info-card">
              <h3>STEM &amp; Smart Labs</h3>
              <p>
                Interactive digital classrooms, Physics, Chemistry &amp; Biology laboratories, plus
                two dedicated Computer &amp; Robotics innovation labs.
              </p>
            </article>
            <article class="info-card">
              <h3>Sports &amp; Library</h3>
              <p>
                12,000+ volume library, full-size football ground, basketball court, indoor
                auditorium, and trained infirmary support.
              </p>
            </article>
          </div>
        </div>
      </section>

      <!-- Smart Parent & Student AI Tools (Beyond the Chatbot) -->
      <section id="smart-tools" class="section tools-section">
        <div class="container">
          <div class="tools-intro">
            <span class="tools-eyebrow">Interactive Campus Utilities</span>
            <h2 class="section-title" style="margin-bottom: 6px;">
              Smart Parent &amp; Student Tools
            </h2>
            <p class="tools-sub">
              Instant fee &amp; bus planning for admissions, plus one-click school circular summaries
              in English or Malayalam.
            </p>
          </div>

          <div class="tools-grid">
            <!-- Tool 1: Admission, Fee & Bus Planner -->
            <div class="tool-card">
              <h3>1. Admission, Fee &amp; Bus Planner</h3>
              <p class="tool-desc">
                Select your child’s applying class and pickup town to get an exact fee, transport,
                and document brief.
              </p>

              <div class="form-row">
                <label for="gradeSelect">Applying Class</label>
                <select id="gradeSelect" class="form-control" [(ngModel)]="plannerGrade">
                  <option value="Kindergarten (LKG / UKG)">Kindergarten (LKG / UKG)</option>
                  <option value="Primary (Classes I–V)">Primary (Classes I–V)</option>
                  <option value="Middle School (Classes VI–VIII)">Middle School (Classes VI–VIII)</option>
                  <option value="High School (Classes IX–X)">High School (Classes IX–X)</option>
                  <option value="Senior Secondary (Classes XI–XII)">Senior Secondary (Classes XI–XII)</option>
                </select>
              </div>

              <div class="form-row">
                <label for="pickupInput">Bus Pickup Town / Area (optional)</label>
                <input
                  id="pickupInput"
                  type="text"
                  class="form-control"
                  placeholder="e.g. Chalakudy, Kodungallur, Thrissur, Mala"
                  [(ngModel)]="plannerPickup"
                />
              </div>

              <div class="form-row">
                <label for="notesInput">Any Question or Note (optional)</label>
                <input
                  id="notesInput"
                  type="text"
                  class="form-control"
                  placeholder="e.g. Transferring from another CBSE school"
                  [(ngModel)]="plannerNotes"
                />
              </div>

              <button
                type="button"
                class="tool-btn"
                [disabled]="isPlanning()"
                (click)="generatePlan()"
              >
                {{ isPlanning() ? 'Generating Brief…' : 'Generate Admission & Fee Brief' }}
              </button>

              @if (plannerError()) {
                <div class="tool-err">{{ plannerError() }}</div>
              }

              @if (planResult(); as plan) {
                <div class="tool-output">
                  <div class="out-block">
                    <strong>Fee Breakdown</strong>
                    <p>{{ plan.annual_fee_summary }}</p>
                  </div>
                  <div class="out-block">
                    <strong>School Bus Transport</strong>
                    <p>{{ plan.transport_note }}</p>
                  </div>
                  <div class="out-block">
                    <strong>Required Documents</strong>
                    <ul>
                      @for (doc of plan.required_documents; track doc) {
                        <li>{{ doc }}</li>
                      }
                    </ul>
                  </div>
                  <div class="out-block">
                    <strong>Next Steps</strong>
                    <p>{{ plan.next_steps }}</p>
                  </div>
                </div>
              }
            </div>

            <!-- Tool 2: School Notice Summarizer & Translator -->
            <div class="tool-card">
              <div class="tool-head-row">
                <h3>2. Circular Summarizer &amp; Translator</h3>
                <button type="button" class="sample-link-btn" (click)="fillSampleNotice()">
                  Load Sample Notice
                </button>
              </div>
              <p class="tool-desc">
                Paste any school notice or attach a PDF/image circular to extract key dates &amp;
                action items in English or മലയാളം.
              </p>

              <div class="form-row">
                <label for="noticeArea">Paste Circular / Notice Text</label>
                <textarea
                  id="noticeArea"
                  rows="4"
                  class="form-control"
                  placeholder="Paste school notice text here, or attach a file below..."
                  [(ngModel)]="noticeText"
                ></textarea>
              </div>

              <div class="notice-controls">
                <label class="file-pick-btn">
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
                    style="display: none;"
                    (change)="onNoticeFileSelected($event)"
                  />
                  {{ noticeFile ? noticeFile.name : '+ Attach PDF / Image' }}
                </label>

                <div class="lang-switch">
                  <button
                    type="button"
                    [class.active]="noticeLang === 'en'"
                    (click)="noticeLang = 'en'"
                  >
                    English
                  </button>
                  <button
                    type="button"
                    [class.active]="noticeLang === 'ml'"
                    (click)="noticeLang = 'ml'"
                  >
                    മലയാളം
                  </button>
                </div>
              </div>

              <button
                type="button"
                class="tool-btn"
                [disabled]="isSummarizing() || (!noticeText.trim() && !noticeFile)"
                (click)="runNoticeSummary()"
              >
                {{ isSummarizing() ? 'Summarizing…' : 'Summarize Circular' }}
              </button>

              @if (noticeError()) {
                <div class="tool-err">{{ noticeError() }}</div>
              }

              @if (noticeResult(); as nRes) {
                <div class="tool-output">
                  <div class="out-block">
                    <strong>{{ nRes.title }}</strong>
                    <p>{{ nRes.summary }}</p>
                  </div>
                  @if (nRes.key_points.length > 0) {
                    <div class="out-block">
                      <strong>Key Action Items</strong>
                      <ul>
                        @for (pt of nRes.key_points; track pt) {
                          <li>{{ pt }}</li>
                        }
                      </ul>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer id="contact" class="site-footer">
        <div class="container footer-inner">
          <div>
            <strong>ABC Public School</strong> — Koodalmanikyam Road, Irinjalakuda, Thrissur,
            Kerala 680121 • Phone: +91 480 282 5678
          </div>
          <div>
            Demo Host Website for <strong>School AI Platform</strong>
          </div>
        </div>
      </footer>

      <!-- Independent Floating Chatbot Widget -->
      <gj-school-widget schoolCode="SCHOOL_001" apiUrl="http://127.0.0.1:8000" />
    </div>
  `,
  styles: [
    `
      .school-page {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        background: #f8fafc;
        color: #0f172a;
      }

      .container {
        width: 100%;
        max-width: 1140px;
        margin: 0 auto;
        padding: 0 20px;
      }

      .top-strip {
        background: #0f172a;
        color: #cbd5e1;
        font-size: 12.5px;
        padding: 8px 0;
      }

      .top-strip-inner {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }

      .site-header {
        background: #ffffff;
        border-bottom: 1px solid #e2e8f0;
        position: sticky;
        top: 0;
        z-index: 20;
      }

      .nav-inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-top: 12px;
        padding-bottom: 12px;
        gap: 16px;
      }

      .school-brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .school-crest-img {
        width: 46px;
        height: 46px;
        object-fit: contain;
        flex-shrink: 0;
      }

      .school-name {
        font-size: 17.5px;
        font-weight: 700;
        letter-spacing: -0.015em;
        color: #0f172a;
      }

      .school-loc {
        font-size: 12.5px;
        color: #64748b;
      }

      .nav-links {
        display: flex;
        gap: 22px;
      }

      .nav-links a {
        text-decoration: none;
        color: #334155;
        font-size: 14px;
        font-weight: 500;
      }

      .nav-links a:hover {
        color: #1b4bb8;
      }

      .hero {
        background: linear-gradient(135deg, #eff6ff 0%, #ffffff 65%, #f8fafc 100%);
        padding: 48px 0 54px;
        border-bottom: 1px solid #e2e8f0;
      }

      .hero-grid {
        display: grid;
        grid-template-columns: 1.3fr 0.9fr;
        gap: 32px;
        align-items: start;
      }

      .hero-pill {
        display: inline-block;
        background: #eff6ff;
        color: #1b4bb8;
        border: 1px solid #bfdbfe;
        font-size: 12px;
        font-weight: 600;
        padding: 5px 12px;
        border-radius: 999px;
        margin-bottom: 14px;
      }

      .hero h1 {
        margin: 0 0 12px;
        font-size: 34px;
        letter-spacing: -0.02em;
        line-height: 1.18;
        color: #0f172a;
      }

      .hero p {
        margin: 0 0 22px;
        font-size: 15px;
        line-height: 1.65;
        color: #475569;
      }

      /* Smart Search Box */
      .smart-search-box {
        background: #ffffff;
        border: 1px solid #dbe4f0;
        border-radius: 16px;
        padding: 14px;
        box-shadow: 0 10px 28px rgba(27, 75, 184, 0.08);
      }

      .search-form {
        display: flex;
        align-items: center;
        gap: 10px;
        background: #f8fafc;
        border: 1.5px solid #e2e8f0;
        border-radius: 12px;
        padding: 6px 6px 6px 12px;
      }

      .search-form:focus-within {
        background: #ffffff;
        border-color: #1b4bb8;
        box-shadow: 0 0 0 3px rgba(27, 75, 184, 0.12);
      }

      .search-ico {
        width: 18px;
        height: 18px;
        color: #64748b;
        flex-shrink: 0;
      }

      .search-input {
        flex: 1 1 auto;
        border: none;
        background: transparent;
        outline: none;
        font-family: inherit;
        font-size: 14px;
        color: #0f172a;
        min-width: 0;
      }

      .search-btn {
        border: none;
        border-radius: 9px;
        background: linear-gradient(135deg, #163e99 0%, #1b4bb8 60%, #2b66df 100%);
        color: #ffffff;
        font-family: inherit;
        font-size: 13.5px;
        font-weight: 600;
        padding: 9px 16px;
        cursor: pointer;
        flex-shrink: 0;
      }

      .search-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      .search-chips {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin-top: 10px;
        font-size: 12px;
        color: #64748b;
      }

      .sample-chip {
        background: #f1f5f9;
        border: 1px solid #e2e8f0;
        color: #334155;
        font-family: inherit;
        font-size: 12px;
        font-weight: 500;
        padding: 4px 10px;
        border-radius: 999px;
        cursor: pointer;
      }

      .sample-chip:hover {
        background: #eff6ff;
        border-color: #1b4bb8;
        color: #1b4bb8;
      }

      .search-result-card {
        margin-top: 14px;
        padding: 14px 16px;
        background: #f8faff;
        border: 1px solid #bfdbfe;
        border-radius: 12px;
      }

      .search-result-card.search-err {
        background: #fef2f2;
        border-color: #fecaca;
        color: #991b1b;
        font-size: 13.5px;
      }

      .res-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
      }

      .res-badge {
        display: inline-block;
        font-size: 10.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #1b4bb8;
        margin-bottom: 3px;
      }

      .res-head h4 {
        margin: 0;
        font-size: 15.5px;
        color: #0f172a;
      }

      .res-close {
        border: none;
        background: transparent;
        font-size: 20px;
        line-height: 1;
        color: #64748b;
        cursor: pointer;
      }

      .res-summary {
        margin: 8px 0 0 !important;
        font-size: 14px !important;
        line-height: 1.58 !important;
        color: #1e293b !important;
      }

      .res-list {
        margin: 8px 0 0;
        padding-left: 18px;
        font-size: 13.25px;
        color: #334155;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .res-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px solid #dbeafe;
      }

      .res-sources {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .res-src-pill {
        font-size: 11px;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        color: #475569;
        padding: 2px 8px;
        border-radius: 6px;
      }

      .res-links {
        display: flex;
        gap: 12px;
      }

      .res-anchor {
        font-size: 12.5px;
        font-weight: 600;
        color: #1b4bb8;
        text-decoration: none;
      }

      .hero-actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }

      .btn-primary,
      .btn-secondary {
        display: inline-block;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 13.5px;
        font-weight: 600;
        text-decoration: none;
      }

      .btn-primary {
        background: #1b4bb8;
        color: #ffffff;
      }

      .btn-secondary {
        background: #ffffff;
        color: #1e293b;
        border: 1px solid #cbd5e1;
      }

      .hero-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-top: 3.5px solid #1b4bb8;
        border-radius: 16px;
        padding: 22px;
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.05);
      }

      .hero-card-head {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 14px;
      }

      .mini-crest {
        width: 38px;
        height: 38px;
      }

      .hero-card-head h3 {
        margin: 0;
        font-size: 16px;
        color: #0f172a;
      }

      .hero-card-head span {
        font-size: 12px;
        color: #64748b;
      }

      .hero-card ul {
        margin: 0;
        padding-left: 18px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 13.75px;
        color: #334155;
      }

      .section {
        padding: 48px 0;
      }

      .section-title {
        margin: 0 0 22px;
        font-size: 24px;
        letter-spacing: -0.015em;
        color: #0f172a;
      }

      .cards-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 20px;
      }

      .info-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 20px;
      }

      .info-card h3 {
        margin: 0 0 8px;
        font-size: 16px;
        color: #0f172a;
      }

      .info-card p {
        margin: 0;
        font-size: 14px;
        line-height: 1.6;
        color: #475569;
      }

      /* Smart Parent Tools Section */
      .tools-section {
        background: #ffffff;
        border-top: 1px solid #e2e8f0;
        border-bottom: 1px solid #e2e8f0;
        flex: 1 0 auto;
      }

      .tools-eyebrow {
        display: inline-block;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #1b4bb8;
        margin-bottom: 6px;
      }

      .tools-sub {
        margin: 0 0 24px;
        font-size: 14.5px;
        color: #475569;
      }

      .tools-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 22px;
        align-items: start;
      }

      .tool-card {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 22px;
      }

      .tool-head-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
      }

      .tool-card h3 {
        margin: 0 0 6px;
        font-size: 17px;
        color: #0f172a;
      }

      .tool-desc {
        margin: 0 0 16px;
        font-size: 13.5px;
        color: #475569;
        line-height: 1.5;
      }

      .sample-link-btn {
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #1b4bb8;
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        padding: 5px 10px;
        border-radius: 8px;
        cursor: pointer;
        flex-shrink: 0;
      }

      .form-row {
        margin-bottom: 12px;
      }

      .form-row label {
        display: block;
        font-size: 12.5px;
        font-weight: 600;
        color: #334155;
        margin-bottom: 5px;
      }

      .form-control {
        width: 100%;
        padding: 9px 11px;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        background: #ffffff;
        font-family: inherit;
        font-size: 13.5px;
        color: #0f172a;
      }

      .form-control:focus {
        outline: none;
        border-color: #1b4bb8;
        box-shadow: 0 0 0 3px rgba(27, 75, 184, 0.12);
      }

      .notice-controls {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 14px;
      }

      .file-pick-btn {
        display: inline-flex;
        align-items: center;
        background: #ffffff;
        border: 1px dashed #94a3b8;
        color: #334155;
        font-size: 12.5px;
        font-weight: 500;
        padding: 6px 11px;
        border-radius: 8px;
        cursor: pointer;
      }

      .lang-switch {
        display: inline-flex;
        background: #e2e8f0;
        border-radius: 8px;
        padding: 2px;
      }

      .lang-switch button {
        border: none;
        background: transparent;
        color: #475569;
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        padding: 5px 10px;
        border-radius: 6px;
        cursor: pointer;
      }

      .lang-switch button.active {
        background: #ffffff;
        color: #1b4bb8;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1);
      }

      .tool-btn {
        width: 100%;
        border: none;
        border-radius: 10px;
        background: linear-gradient(135deg, #163e99 0%, #1b4bb8 60%, #2b66df 100%);
        color: #ffffff;
        font-family: inherit;
        font-size: 13.75px;
        font-weight: 600;
        padding: 11px 16px;
        cursor: pointer;
      }

      .tool-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      .tool-err {
        margin-top: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #991b1b;
        font-size: 13px;
      }

      .tool-output {
        margin-top: 16px;
        background: #ffffff;
        border: 1px solid #dbe4f0;
        border-radius: 12px;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .out-block strong {
        display: block;
        font-size: 12.5px;
        color: #1b4bb8;
        margin-bottom: 3px;
      }

      .out-block p,
      .out-block ul {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.55;
        color: #1e293b;
      }

      .out-block ul {
        padding-left: 18px;
      }

      .site-footer {
        margin-top: auto;
        background: #0f172a;
        color: #cbd5e1;
        padding: 20px 0;
        font-size: 13px;
      }

      .footer-inner {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }

      @media (max-width: 900px) {
        .hero-grid,
        .cards-grid,
        .tools-grid {
          grid-template-columns: 1fr;
        }

        .nav-links {
          display: none;
        }

        .hero h1 {
          font-size: 27px;
        }
      }
    `,
  ],
})
export class DemoSchoolComponent {
  private readonly smartSite = inject(SmartSiteService);

  // Smart Search state
  searchQuery = '';
  readonly sampleSearches = [
    'Class 5 fees',
    'Documents for admission',
    'Bus from Chalakudy',
    'Principal meeting hours',
  ];
  readonly isSearching = signal(false);
  readonly searchResult = signal<SmartSearchResult | null>(null);
  readonly searchError = signal('');

  // Admission & Fee Planner state
  plannerGrade = 'Primary (Classes I–V)';
  plannerPickup = '';
  plannerNotes = '';
  readonly isPlanning = signal(false);
  readonly planResult = signal<AdmissionPlanResult | null>(null);
  readonly plannerError = signal('');

  // Circular Summarizer state
  noticeText = '';
  noticeLang: 'en' | 'ml' = 'en';
  noticeFile: File | null = null;
  readonly isSummarizing = signal(false);
  readonly noticeResult = signal<NoticeSummaryResult | null>(null);
  readonly noticeError = signal('');

  triggerSampleSearch(sample: string): void {
    this.searchQuery = sample;
    this.runSmartSearch();
  }

  runSmartSearch(): void {
    const q = this.searchQuery.trim();
    if (!q || this.isSearching()) {
      return;
    }

    this.isSearching.set(true);
    this.searchError.set('');

    this.smartSite.smartSearch(q).subscribe({
      next: (res) => {
        this.searchResult.set(res);
        this.isSearching.set(false);
      },
      error: (err) => {
        this.searchError.set(
          err?.error?.error?.message || 'Unable to run smart search right now.'
        );
        this.isSearching.set(false);
      },
    });
  }

  clearSearch(): void {
    this.searchResult.set(null);
    this.searchError.set('');
  }

  generatePlan(): void {
    if (this.isPlanning()) {
      return;
    }
    this.isPlanning.set(true);
    this.plannerError.set('');

    this.smartSite
      .getAdmissionPlan(this.plannerGrade, this.plannerPickup, this.plannerNotes)
      .subscribe({
        next: (plan) => {
          this.planResult.set(plan);
          this.isPlanning.set(false);
        },
        error: (err) => {
          this.plannerError.set(
            err?.error?.error?.message || 'Could not generate brief right now.'
          );
          this.isPlanning.set(false);
        },
      });
  }

  fillSampleNotice(): void {
    this.noticeText =
      'CIRCULAR: Annual Science & Robotics Expo 2026 will be held on Saturday, October 17, 2026 from 9:00 AM to 3:00 PM in the Main Auditorium at ABC Public School, Irinjalakuda. Students of Classes V to XII participating in working models must register their project titles with their Class Teacher on or before October 5. Parents are invited to visit between 10:30 AM and 2:30 PM. School buses will run on regular morning routes and depart at 3:30 PM.';
  }

  onNoticeFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.noticeFile = input.files?.[0] || null;
  }

  runNoticeSummary(): void {
    if (this.isSummarizing() || (!this.noticeText.trim() && !this.noticeFile)) {
      return;
    }
    this.isSummarizing.set(true);
    this.noticeError.set('');

    this.smartSite
      .summarizeNotice(this.noticeText, this.noticeLang, this.noticeFile)
      .subscribe({
        next: (summary) => {
          this.noticeResult.set(summary);
          this.isSummarizing.set(false);
        },
        error: (err) => {
          this.noticeError.set(
            err?.error?.error?.message || 'Could not summarize circular right now.'
          );
          this.isSummarizing.set(false);
        },
      });
  }
}
