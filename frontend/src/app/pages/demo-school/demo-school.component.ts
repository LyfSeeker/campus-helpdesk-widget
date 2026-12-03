import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GjSchoolWidgetComponent } from '../../widget/gj-school-widget.component';

interface SchoolSearchEntry {
  id: string;
  targetId: string;
  category: string;
  title: string;
  summary: string;
  keywords: string;
}

interface CampusCard {
  id: string;
  category: string;
  title: string;
  description: string;
  meta: string;
  icon: 'admissions' | 'labs' | 'sports' | 'bus' | 'curriculum' | 'office';
  keywords: string;
}

interface HeroSlide {
  id: string;
  label: string;
  videoUrl: string;
  posterUrl: string;
}

interface CampusGalleryItem {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
}

interface SchoolNotice {
  date: string;
  tag: string;
  title: string;
}

@Component({
  selector: 'app-demo-school',
  standalone: true,
  imports: [FormsModule, GjSchoolWidgetComponent],
  template: `
    <div class="school-page">
      <!-- Top Academic Strip -->
      <div class="top-strip">
        <div class="container top-strip-inner">
          <div class="strip-left">
            <span class="strip-badge">Admissions Open 2026–27</span>
            <span>CBSE Affiliation No: 930012 • Irinjalakuda, Thrissur, Kerala</span>
          </div>
          <div class="strip-right">
            <span>+91 480 282 5678</span>
            <span aria-hidden="true">•</span>
            <span>info&#64;abcpublicschool.edu.in</span>
          </div>
        </div>
      </div>

      <!-- School Navbar -->
      <header class="site-header">
        <div class="container nav-inner">
          <a href="#about" class="school-brand">
            <img
              src="/assets/abc-school-logo.svg"
              alt="ABC Public School Crest"
              class="school-crest-img"
            />
            <div>
              <div class="school-name">ABC Public School</div>
              <div class="school-loc">Irinjalakuda, Thrissur, Kerala</div>
            </div>
          </a>

          <nav class="nav-links" aria-label="Main Navigation">
            <a href="#about">About</a>
            <a href="#admissions">Admissions</a>
            <a href="#facilities">Facilities</a>
            <a href="#campus-life">Campus Life</a>
            <a href="#contact">Contact</a>
          </nav>

          <!-- Normal Website Search -->
          <div class="site-search" #searchWrapper>
            <form class="search-bar" (ngSubmit)="submitSearch()" role="search">
              <svg viewBox="0 0 20 20" fill="none" class="search-icon" aria-hidden="true">
                <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.8" />
                <path
                  d="M13.6 13.6L17.2 17.2"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                />
              </svg>
              <input
                type="search"
                name="siteSearch"
                class="search-input"
                placeholder="Search admissions, buses, labs..."
                aria-label="Search school website"
                autocomplete="off"
                [ngModel]="searchQuery()"
                (ngModelChange)="onQueryChange($event)"
                (focus)="onSearchFocus()"
                (keydown.escape)="closeSearchDropdown()"
              />
              @if (searchQuery().trim().length > 0) {
                <button
                  type="button"
                  class="search-clear"
                  aria-label="Clear search"
                  (click)="clearSearch()"
                >
                  ×
                </button>
              }
            </form>

            @if (searchOpen() && searchQuery().trim().length > 0) {
              <div class="search-dropdown" role="listbox" aria-label="Search results">
                @if (searchResults().length > 0) {
                  <div class="dropdown-meta">
                    {{ searchResults().length }}
                    {{ searchResults().length === 1 ? 'result' : 'results' }} on this page
                  </div>
                  @for (item of searchResults(); track item.id) {
                    <button
                      type="button"
                      class="search-item"
                      role="option"
                      (click)="jumpToSection(item.targetId)"
                    >
                      <span class="item-cat">{{ item.category }}</span>
                      <div class="item-title">{{ item.title }}</div>
                      <div class="item-summary">{{ item.summary }}</div>
                    </button>
                  }
                } @else {
                  <div class="search-empty">
                    No matching sections found for “{{ searchQuery().trim() }}”.
                    <span>Try: admissions, timings, bus, library, notices, or contact.</span>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </header>

      <!-- Full-Bleed Hero with Background School Video Slideshow -->
      <section id="about" class="hero">
        <div class="hero-media-layer" aria-hidden="true">
          @for (slide of heroSlides; track slide.id; let i = $index) {
            <div class="hero-slide" [class.slide-active]="activeSlide() === i">
              @if (!failedVideos()[slide.id]) {
                <video
                  class="hero-video"
                  autoplay
                  loop
                  muted
                  playsinline
                  preload="metadata"
                  [muted]="true"
                  [poster]="slide.posterUrl"
                  [src]="slide.videoUrl"
                  (error)="markVideoFailed(slide.id)"
                ></video>
              } @else {
                <img class="hero-fallback-img" [src]="slide.posterUrl" [alt]="slide.label" />
              }
            </div>
          }
          <div class="hero-scrim"></div>
        </div>

        <div class="container hero-grid">
          <div class="hero-copy">
            <span class="hero-pill">Established 2004 • Thrissur District, Kerala</span>
            <h1>Empowering Young Minds in the Heart of Irinjalakuda</h1>
            <p class="hero-desc">
              ABC Public School offers holistic CBSE education from Kindergarten to Senior Secondary
              on Koodalmanikyam Road, combining modern STEM classrooms, cultural values, and vibrant
              campus life.
            </p>

            <div class="hero-actions">
              <a href="#admissions" class="btn-primary">Explore Admissions</a>
              <a href="#campus-life" class="btn-secondary">Life at Campus</a>
            </div>

            <div class="hero-stats">
              <div class="stat-item">
                <strong>KG – XII</strong>
                <span>CBSE Curriculum</span>
              </div>
              <div class="stat-divider" aria-hidden="true"></div>
              <div class="stat-item">
                <strong>14 Routes</strong>
                <span>District School Buses</span>
              </div>
              <div class="stat-divider" aria-hidden="true"></div>
              <div class="stat-item">
                <strong>12,000+</strong>
                <span>Library Books</span>
              </div>
            </div>

            <!-- Background Video Slideshow Controls -->
            <div class="slideshow-bar" aria-label="Campus video slideshow controls">
              <span class="slide-caption">{{ heroSlides[activeSlide()].label }}</span>
              <div class="slide-controls">
                <button
                  type="button"
                  class="slide-ctrl-btn"
                  aria-label="Previous campus video"
                  (click)="prevSlide()"
                >
                  ‹
                </button>
                <button
                  type="button"
                  class="slide-ctrl-btn"
                  [attr.aria-label]="slideshowPaused() ? 'Play slideshow' : 'Pause slideshow'"
                  (click)="togglePause()"
                >
                  {{ slideshowPaused() ? '▶' : '❚❚' }}
                </button>
                <button
                  type="button"
                  class="slide-ctrl-btn"
                  aria-label="Next campus video"
                  (click)="nextSlide()"
                >
                  ›
                </button>
                <div class="slide-dots">
                  @for (slide of heroSlides; track slide.id; let i = $index) {
                    <button
                      type="button"
                      class="slide-dot"
                      [class.dot-active]="activeSlide() === i"
                      [attr.aria-label]="'Show ' + slide.label"
                      (click)="goToSlide(i)"
                    ></button>
                  }
                </div>
              </div>
            </div>
          </div>

          <aside
            id="timings"
            class="hero-card"
            [class.section-highlight]="highlightedId() === 'timings'"
          >
            <div class="hero-card-head">
              <img src="/assets/abc-school-logo.svg" alt="ABC Crest" class="mini-crest" />
              <div>
                <h3>Irinjalakuda Campus Snapshot</h3>
                <span>Koodalmanikyam Road • 680121</span>
              </div>
            </div>

            <dl class="snapshot-list">
              <div class="snapshot-row">
                <dt>School Timings</dt>
                <dd>8:45 AM – 3:15 PM (Mon–Fri)</dd>
              </div>
              <div class="snapshot-row">
                <dt>Kindergarten</dt>
                <dd>9:00 AM – 12:45 PM</dd>
              </div>
              <div class="snapshot-row">
                <dt>Bus Routes</dt>
                <dd>14 buses across Irinjalakuda, Chalakudy, Kodungallur &amp; Thrissur</dd>
              </div>
              <div class="snapshot-row">
                <dt>Office Hours</dt>
                <dd>8:30 AM – 4:00 PM (Mon–Sat)</dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      <!-- Facilities & Academics Section -->
      <section id="facilities" class="section academic-bg">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="section-eyebrow">Academics &amp; Infrastructure</span>
              <h2 class="section-title">A Campus Built for Curious Learners</h2>
            </div>
            <p class="section-sub">
              Modern classrooms, dedicated laboratories, safe transport, and supportive faculty across
              every stage of schooling.
            </p>
          </div>

          <div class="cards-grid">
            @for (card of campusCards; track card.id) {
              <article
                [id]="card.id"
                class="info-card"
                [class.section-highlight]="highlightedId() === card.id"
              >
                <div class="card-top">
                  <span class="card-icon" aria-hidden="true">
                    @switch (card.icon) {
                      @case ('admissions') {
                        <svg viewBox="0 0 24 24" fill="none">
                          <path
                            d="M12 3L2 8l10 5 10-5-10-5z"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linejoin="round"
                          />
                          <path
                            d="M6 10.5V16c0 1.8 2.7 3 6 3s6-1.2 6-3v-5.5"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linecap="round"
                          />
                        </svg>
                      }
                      @case ('labs') {
                        <svg viewBox="0 0 24 24" fill="none">
                          <path
                            d="M9 3h6M10 3v5l-4.8 8.2A2 2 0 0 0 6.9 19h10.2a2 2 0 0 0 1.7-2.8L14 8V3"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      }
                      @case ('sports') {
                        <svg viewBox="0 0 24 24" fill="none">
                          <path
                            d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linecap="round"
                          />
                          <path
                            d="M6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12A2.5 2.5 0 0 1 6.5 3z"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linejoin="round"
                          />
                        </svg>
                      }
                      @case ('bus') {
                        <svg viewBox="0 0 24 24" fill="none">
                          <rect
                            x="4"
                            y="4"
                            width="16"
                            height="13"
                            rx="3"
                            stroke="currentColor"
                            stroke-width="1.8"
                          />
                          <path
                            d="M4 11h16M8 17v2M16 17v2"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linecap="round"
                          />
                        </svg>
                      }
                      @case ('curriculum') {
                        <svg viewBox="0 0 24 24" fill="none">
                          <rect
                            x="3"
                            y="4"
                            width="18"
                            height="14"
                            rx="2"
                            stroke="currentColor"
                            stroke-width="1.8"
                          />
                          <path
                            d="M8 21h8M12 18v3M7 9h10M7 13h6"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linecap="round"
                          />
                        </svg>
                      }
                      @case ('office') {
                        <svg viewBox="0 0 24 24" fill="none">
                          <path
                            d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L9.1 10.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linejoin="round"
                          />
                        </svg>
                      }
                    }
                  </span>
                  <span class="card-tag">{{ card.category }}</span>
                </div>
                <h3>{{ card.title }}</h3>
                <p>{{ card.description }}</p>
                <div class="card-meta">{{ card.meta }}</div>
              </article>
            }
          </div>
        </div>
      </section>

      <!-- Campus Life Gallery & School Notice Board -->
      <section
        id="campus-life"
        class="section campus-life-section"
        [class.section-highlight]="highlightedId() === 'campus-life'"
      >
        <div class="container">
          <div class="section-head">
            <div>
              <span class="section-eyebrow">Campus Gallery &amp; Circulars</span>
              <h2 class="section-title">Life at ABC Public School</h2>
            </div>
            <p class="section-sub">
              Snapshots from our Irinjalakuda campus alongside upcoming school events and notices.
            </p>
          </div>

          <div class="campus-split">
            <div class="gallery-grid">
              @for (photo of campusGallery; track photo.id) {
                <figure class="gallery-card">
                  <img [src]="photo.imageUrl" [alt]="photo.title" loading="lazy" />
                  <figcaption>
                    <strong>{{ photo.title }}</strong>
                    <span>{{ photo.subtitle }}</span>
                  </figcaption>
                </figure>
              }
            </div>

            <aside
              id="notices"
              class="notice-board"
              [class.section-highlight]="highlightedId() === 'notices'"
            >
              <div class="notice-head">
                <span class="notice-pin">Campus Bulletin</span>
                <h3>School Notice Board</h3>
              </div>
              <ul class="notice-list">
                @for (notice of schoolNotices; track notice.title) {
                  <li>
                    <div class="notice-meta">
                      <span class="notice-date">{{ notice.date }}</span>
                      <span class="notice-tag">{{ notice.tag }}</span>
                    </div>
                    <p>{{ notice.title }}</p>
                  </li>
                }
              </ul>
            </aside>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer
        id="contact"
        class="site-footer"
        [class.footer-highlight]="highlightedId() === 'contact'"
      >
        <div class="container footer-inner">
          <div>
            <strong>ABC Public School</strong> — Koodalmanikyam Road, Irinjalakuda, Thrissur,
            Kerala 680121
            <span class="footer-contact"> • +91 480 282 5678 • info&#64;abcpublicschool.edu.in</span>
          </div>
          <div>
            Demo Host Website for <strong>GJ School AI Assistant</strong> (GJ Infotech)
          </div>
        </div>
      </footer>

      <!-- Embeddable GJ School AI Widget (Isolated via Shadow DOM) -->
      <gj-school-widget schoolCode="SCHOOL_001" apiUrl="http://127.0.0.1:8000" />
    </div>
  `,
  styles: [
    `
      .site-header {
        background: rgba(255, 255, 255, 0.96);
        backdrop-filter: blur(8px);
        border-bottom: 1px solid #e5dfd3;
        position: sticky;
        top: 0;
        z-index: 25;
      }

      .nav-inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 11px 0;
        gap: 16px;
      }

      .school-brand {
        display: flex;
        align-items: center;
        gap: 11px;
        text-decoration: none;
        flex-shrink: 0;
      }

      .school-crest-img {
        width: 44px;
        height: 44px;
        object-fit: contain;
      }

      .school-name {
        font-size: 17px;
        font-weight: 700;
        letter-spacing: -0.015em;
        color: #0b1d45;
      }

      .school-loc {
        font-size: 12px;
        color: #64748b;
      }

      .nav-links {
        display: flex;
        gap: 20px;
        margin-left: auto;
      }

      .nav-links a {
        text-decoration: none;
        color: #1e293b;
        font-size: 13.75px;
        font-weight: 600;
      }

      .nav-links a:hover {
        color: #1d4ed8;
      }

      /* Normal Website Search */
      .site-search {
        position: relative;
        width: 265px;
        flex-shrink: 0;
      }

      .search-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        background: #f4f1ea;
        border: 1px solid #d6cfc1;
        border-radius: 999px;
        padding: 6px 12px;
      }

      .search-bar:focus-within {
        background: #ffffff;
        border-color: #1d4ed8;
        box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14);
      }

      .search-icon {
        width: 15px;
        height: 15px;
        color: #64748b;
        flex-shrink: 0;
      }

      .search-input {
        border: none;
        background: transparent;
        outline: none;
        width: 100%;
        font-size: 13.25px;
        color: #0f172a;
        font-family: inherit;
      }

      .search-input::-webkit-search-cancel-button {
        -webkit-appearance: none;
        appearance: none;
      }

      .search-clear {
        border: 0;
        background: #e2dcd0;
        color: #334155;
        width: 18px;
        height: 18px;
        font-size: 13px;
      }

      .search-dropdown {
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        width: min(360px, 90vw);
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        box-shadow: 0 18px 38px rgba(15, 23, 42, 0.16);
        overflow: hidden;
        z-index: 40;
      }

      .dropdown-meta {
        padding: 8px 14px;
        font-size: 11px;
        font-weight: 700;
        color: #64748b;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
        text-transform: uppercase;
      }

      .search-item {
        width: 100%;
        text-align: left;
        border: none;
        border-bottom: 1px solid #f1f5f9;
        background: #ffffff;
        padding: 11px 14px;
        cursor: pointer;
        display: block;
        font-family: inherit;
      }

      .search-item:hover {
        background: #eff6ff;
      }

      .item-cat {
        display: inline-block;
        font-size: 10.5px;
        font-weight: 700;
        color: #1d4ed8;
        background: #dbeafe;
        padding: 2px 7px;
        border-radius: 999px;
        margin-bottom: 4px;
      }

      .item-title {
        font-size: 13.5px;
        font-weight: 600;
        color: #0f172a;
      }

      .item-summary {
        font-size: 12px;
        color: #475569;
      }

      .search-empty {
        padding: 16px 14px;
        font-size: 13px;
        color: #334155;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .search-empty span {
        font-size: 12px;
        color: #64748b;
      }

      /* Hero Video Slideshow */
      .hero {
        position: relative;
        overflow: hidden;
        padding: 58px 0;
        background: #0b1d45;
        color: #ffffff;
      }

      .hero-media-layer {
        position: absolute;
        inset: 0;
        z-index: 0;
      }

      .hero-slide {
        position: absolute;
        inset: 0;
        opacity: 0;
        transition: opacity 0.9s ease;
      }

      .hero-slide.slide-active {
        opacity: 1;
      }

      .hero-video,
      .hero-fallback-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      .hero-fallback-img {
        animation: kenBurns 12s ease-in-out infinite alternate;
      }

      @keyframes kenBurns {
        from {
          transform: scale(1);
        }
        to {
          transform: scale(1.07);
        }
      }

      .hero-scrim {
        position: absolute;
        inset: 0;
        background: linear-gradient(
          105deg,
          rgba(10, 24, 58, 0.9) 0%,
          rgba(14, 34, 78, 0.72) 55%,
          rgba(10, 24, 58, 0.56) 100%
        );
      }

      .hero-grid {
        position: relative;
        z-index: 2;
        display: grid;
        grid-template-columns: 1.2fr 0.92fr;
        gap: 34px;
        align-items: center;
      }

      .hero-pill {
        display: inline-block;
        background: rgba(245, 158, 11, 0.18);
        color: #fcd34d;
        border: 1px solid rgba(252, 211, 77, 0.45);
        font-size: 12px;
        font-weight: 600;
        padding: 5px 12px;
        border-radius: 999px;
        margin-bottom: 14px;
      }

      .hero h1 {
        margin: 0 0 14px;
        font-size: 37px;
        letter-spacing: -0.025em;
        line-height: 1.15;
        color: #ffffff;
        text-shadow: 0 2px 14px rgba(0, 0, 0, 0.25);
      }

      .hero-desc {
        margin: 0 0 24px;
        font-size: 15.5px;
        line-height: 1.65;
        color: #e2e8f0;
      }

      .hero-actions {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
      }

      .btn-primary,
      .btn-secondary {
        display: inline-block;
        padding: 11px 20px;
        border-radius: 10px;
        font-size: 14px;
        font-weight: 600;
        text-decoration: none;
        transition: transform 0.15s ease, background-color 0.15s ease;
      }

      .btn-primary {
        background: #f59e0b;
        color: #0b1d45;
      }

      .btn-primary:hover {
        background: #fbbf24;
        transform: translateY(-1px);
      }

      .btn-secondary {
        background: rgba(255, 255, 255, 0.14);
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.35);
      }

      .btn-secondary:hover {
        background: rgba(255, 255, 255, 0.22);
        transform: translateY(-1px);
      }

      .hero-stats {
        margin-top: 24px;
        padding-top: 18px;
        border-top: 1px solid rgba(255, 255, 255, 0.2);
        display: flex;
        align-items: center;
        gap: 20px;
        flex-wrap: wrap;
      }

      .stat-item {
        display: flex;
        flex-direction: column;
      }

      .stat-item strong {
        font-size: 16.5px;
        color: #ffffff;
      }

      .stat-item span {
        font-size: 12px;
        color: #cbd5e1;
      }

      .stat-divider {
        width: 1px;
        height: 28px;
        background: rgba(255, 255, 255, 0.25);
      }

      .slideshow-bar {
        margin-top: 20px;
        display: inline-flex;
        align-items: center;
        gap: 14px;
        flex-wrap: wrap;
        background: rgba(11, 29, 69, 0.72);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 999px;
        padding: 6px 12px;
      }

      .slide-caption {
        font-size: 12px;
        color: #e2e8f0;
        font-weight: 500;
      }

      .slide-controls {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .slide-ctrl-btn,
      .search-clear {
        border-radius: 50%;
        cursor: pointer;
        display: grid;
        place-items: center;
        padding: 0;
      }

      .slide-ctrl-btn {
        width: 24px;
        height: 24px;
        border: 1px solid rgba(255, 255, 255, 0.25);
        background: rgba(255, 255, 255, 0.12);
        color: #fff;
        font-size: 12px;
      }

      .slide-dots {
        display: flex;
        gap: 5px;
        margin-left: 4px;
      }

      .slide-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        border: 0;
        padding: 0;
        background: rgba(255, 255, 255, 0.35);
        cursor: pointer;
        transition: width 0.2s, background-color 0.2s;
      }

      .slide-dot.dot-active {
        width: 20px;
        background: #f59e0b;
      }

      .hero-card {
        background: rgba(255, 255, 255, 0.96);
        color: #0f172a;
        border: 1px solid rgba(255, 255, 255, 0.6);
        border-top: 4px solid #f59e0b;
        border-radius: 16px;
        padding: 24px;
        box-shadow: 0 20px 44px rgba(8, 18, 42, 0.32);
      }

      .hero-card-head {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
        padding-bottom: 14px;
        border-bottom: 1px solid #e2e8f0;
      }

      .mini-crest { width: 40px; height: 40px; }
      .hero-card-head h3 { margin: 0; font-size: 16.5px; color: #0b1d45; }
      .hero-card-head span { font-size: 12.25px; color: #64748b; }
      .snapshot-list { margin: 0; display: flex; flex-direction: column; gap: 11px; }
      .snapshot-row { display: grid; grid-template-columns: 116px 1fr; gap: 10px; font-size: 13.5px; line-height: 1.45; }
      .snapshot-row dt { font-weight: 600; color: #0b1d45; }
      .snapshot-row dd { margin: 0; color: #475569; }

      /* Warm School-Like Academic Body */
      .section {
        padding: 52px 0;
      }

      .academic-bg {
        background-color: #fbf8f1;
        background-image:
          radial-gradient(at 10% 15%, rgba(219, 234, 254, 0.55) 0, transparent 48%),
          radial-gradient(at 92% 85%, rgba(254, 243, 199, 0.65) 0, transparent 48%);
        border-bottom: 1px solid #ebe4d5;
      }

      .campus-life-section {
        background-color: #f3efe6;
        background-image: radial-gradient(rgba(15, 37, 84, 0.05) 1px, transparent 1px);
        background-size: 22px 22px;
      }

      .section-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 26px;
        flex-wrap: wrap;
      }

      .section-eyebrow {
        display: inline-block;
        font-size: 11.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.07em;
        color: #b45309;
        margin-bottom: 4px;
      }

      .section-title {
        margin: 0;
        font-size: 25px;
        letter-spacing: -0.02em;
        color: #0b1d45;
      }

      .section-sub {
        margin: 0;
        max-width: 420px;
        font-size: 14px;
        line-height: 1.55;
        color: #475569;
      }

      .cards-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 20px;
      }

      .info-card,
      .gallery-card,
      .notice-board {
        background: #ffffff;
        border: 1px solid #e7e0d2;
        border-radius: 14px;
      }

      .info-card {
        padding: 22px;
        display: flex;
        flex-direction: column;
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.04);
        transition: transform 0.18s ease, box-shadow 0.2s ease, border-color 0.2s ease;
      }

      .info-card:hover,
      .gallery-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 12px 26px rgba(11, 29, 69, 0.08);
        border-color: #cbd5e1;
      }

      .card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
      }

      .card-icon {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: #eff6ff;
        color: #1d4ed8;
        display: grid;
        place-items: center;
      }

      .card-icon svg {
        width: 20px;
        height: 20px;
      }

      .card-tag {
        font-size: 11px;
        font-weight: 600;
        color: #92400e;
        background: #fef3c7;
        padding: 3px 9px;
        border-radius: 999px;
      }

      .info-card h3 {
        margin: 0 0 8px;
        font-size: 16.5px;
        color: #0b1d45;
      }

      .info-card p {
        margin: 0 0 14px;
        font-size: 13.75px;
        line-height: 1.6;
        color: #475569;
        flex: 1 0 auto;
      }

      .card-meta {
        padding-top: 10px;
        border-top: 1px solid #f1f5f9;
        font-size: 12px;
        font-weight: 600;
        color: #1d4ed8;
      }

      .campus-split {
        display: grid;
        grid-template-columns: 1.35fr 0.85fr;
        gap: 22px;
        align-items: start;
      }

      .gallery-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 16px;
      }

      .gallery-card {
        margin: 0;
        overflow: hidden;
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.05);
        transition: transform 0.18s ease, box-shadow 0.2s ease, border-color 0.2s ease;
      }

      .gallery-card img {
        width: 100%;
        height: 168px;
        object-fit: cover;
        display: block;
      }

      .gallery-card figcaption {
        padding: 11px 14px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .gallery-card strong {
        font-size: 14px;
        color: #0b1d45;
      }

      .gallery-card span {
        font-size: 12px;
        color: #64748b;
      }

      .notice-board {
        border-top: 4px solid #0b1d45;
        padding: 20px;
        box-shadow: 0 8px 22px rgba(15, 23, 42, 0.06);
      }

      .notice-head {
        margin-bottom: 14px;
        padding-bottom: 12px;
        border-bottom: 1px solid #f1f5f9;
      }

      .notice-pin {
        display: inline-block;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        color: #b45309;
        letter-spacing: 0.05em;
      }

      .notice-head h3 {
        margin: 4px 0 0;
        font-size: 18px;
        color: #0b1d45;
      }

      .notice-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .notice-list li {
        padding-bottom: 12px;
        border-bottom: 1px dashed #e2e8f0;
      }

      .notice-list li:last-child {
        border-bottom: none;
        padding-bottom: 0;
      }

      .notice-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 4px;
      }

      .notice-date {
        font-size: 11.5px;
        font-weight: 600;
        color: #64748b;
      }

      .notice-tag {
        font-size: 10.5px;
        font-weight: 700;
        color: #1d4ed8;
        background: #eff6ff;
        padding: 2px 8px;
        border-radius: 999px;
      }

      .notice-list p {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.45;
        color: #1e293b;
        font-weight: 500;
      }

      .section-highlight {
        border-color: #1d4ed8 !important;
        box-shadow: 0 0 0 4px rgba(29, 78, 216, 0.18), 0 14px 30px rgba(15, 23, 42, 0.1) !important;
      }

      @media (max-width: 960px) {
        .nav-inner {
          flex-wrap: wrap;
        }

        .nav-links {
          display: none;
        }

        .hero-grid,
        .cards-grid,
        .campus-split {
          grid-template-columns: 1fr;
        }

        .hero h1 {
          font-size: 29px;
        }
      }

      @media (max-width: 600px) {
        .site-search {
          width: 100%;
          order: 3;
        }

        .gallery-grid,
        .snapshot-row {
          grid-template-columns: 1fr;
        }

        .search-dropdown {
          left: 0;
          right: 0;
          width: 100%;
        }
      }
    `,
  ],
})
export class DemoSchoolComponent implements OnInit, OnDestroy {
  @ViewChild('searchWrapper') searchWrapper?: ElementRef<HTMLElement>;

  readonly heroSlides: HeroSlide[] = [
    {
      id: 'classroom',
      label: 'Campus Film: Interactive Classrooms',
      videoUrl: 'https://assets.mixkit.co/videos/35954/35954-720.mp4',
      posterUrl: '/assets/campus-classroom.jpg',
    },
    {
      id: 'library',
      label: 'Campus Film: Central Library & Study Halls',
      videoUrl: 'https://assets.mixkit.co/videos/21589/21589-720.mp4',
      posterUrl: '/assets/campus-grounds.jpg',
    },
    {
      id: 'campus-walk',
      label: 'Campus Film: Thriving Student Community',
      videoUrl: 'https://assets.mixkit.co/videos/4519/4519-720.mp4',
      posterUrl: '/assets/campus-exterior.jpg',
    },
    {
      id: 'morning-arrival',
      label: 'Campus Film: Morning School Pathways',
      videoUrl: 'https://assets.mixkit.co/videos/5886/5886-720.mp4',
      posterUrl: '/assets/campus-lab.jpg',
    },
  ];

  readonly campusGallery: CampusGalleryItem[] = [
    {
      id: 'exterior',
      title: 'Main Academic Courtyard',
      subtitle: 'Koodalmanikyam Road Campus, Irinjalakuda',
      imageUrl: '/assets/campus-exterior.jpg',
    },
    {
      id: 'smart-class',
      title: 'Smart Interactive Classrooms',
      subtitle: 'KG to Class XII Learning Spaces',
      imageUrl: '/assets/campus-classroom.jpg',
    },
    {
      id: 'stem-lab',
      title: 'Science & Robotics Labs',
      subtitle: 'Hands-on Physics, Chemistry, Biology & Coding',
      imageUrl: '/assets/campus-lab.jpg',
    },
    {
      id: 'library-sports',
      title: 'Library & Sports Grounds',
      subtitle: 'Football Field, Basketball Court & 12,000+ Books',
      imageUrl: '/assets/campus-grounds.jpg',
    },
  ];

  readonly schoolNotices: SchoolNotice[] = [
    {
      date: 'January 2026',
      tag: 'Admissions',
      title: 'Application forms open for Nursery to Class IX and Class XI (2026–27).',
    },
    {
      date: 'Mon–Sat',
      tag: 'Office Desk',
      title: 'Campus admission desk open 8:30 AM to 4:00 PM at Irinjalakuda main block.',
    },
    {
      date: 'Transport',
      tag: 'Bus Routes',
      title: 'Bus pass renewals active for Irinjalakuda, Chalakudy, Kodungallur & Thrissur.',
    },
    {
      date: 'Activities',
      tag: 'Clubs',
      title: 'Student registrations open for Science Exhibition, Robotics Club & Sports House Trials.',
    },
  ];

  readonly campusCards: CampusCard[] = [
    {
      id: 'admissions',
      category: 'Admissions',
      title: 'Admissions 2026–27',
      description:
        'Applications open in January for Nursery to Class IX and Class XI. Submit birth certificate, TC (Class II+), report card, and passport photos at our Irinjalakuda campus office.',
      meta: 'Nursery – Class IX & Class XI • Mon–Sat Office Desk',
      icon: 'admissions',
      keywords:
        'admission apply registration january nursery kg class 1 9 11 birth certificate tc transfer certificate report card photo',
    },
    {
      id: 'labs',
      category: 'Facilities',
      title: 'STEM & Smart Labs',
      description:
        'Interactive digital classrooms paired with dedicated Physics, Chemistry, and Biology laboratories plus two Computer & Robotics innovation labs.',
      meta: 'Smart Classrooms • Science, Computer & Robotics Labs',
      icon: 'labs',
      keywords:
        'stem science lab physics chemistry biology computer robotics innovation smart classroom technology',
    },
    {
      id: 'sports',
      category: 'Facilities',
      title: 'Sports & Library',
      description:
        '12,000+ volume central library, full-size football ground, basketball court, indoor multi-purpose auditorium, and trained infirmary support.',
      meta: '12,000+ Books • Football, Basketball & Auditorium',
      icon: 'sports',
      keywords:
        'library books reading sports football basketball auditorium infirmary medical clinic playground',
    },
    {
      id: 'transport',
      category: 'Campus',
      title: 'School Transport Network',
      description:
        '14 school buses operating across Irinjalakuda, Chalakudy, Kodungallur, Mala, and Thrissur town with trained attendants and GPS route tracking.',
      meta: '14 Bus Routes Across Thrissur District',
      icon: 'bus',
      keywords:
        'bus transport route chalakudy kodungallur mala irinjalakuda thrissur pickup drop fees',
    },
    {
      id: 'curriculum',
      category: 'Academics',
      title: 'CBSE Curriculum & Streams',
      description:
        'Affiliation No. 930012 offering NCERT-aligned Foundation, Preparatory, Middle, Secondary, and Senior Secondary Science & Commerce streams.',
      meta: 'CBSE Affiliation No: 930012 • Est. 2004',
      icon: 'curriculum',
      keywords:
        'cbse syllabus ncert affiliation 930012 kindergarten primary secondary senior science commerce fee scholarship',
    },
    {
      id: 'office',
      category: 'Contact',
      title: 'Office & Parent Helpdesk',
      description:
        'Visit our Koodalmanikyam Road campus office for fee enquiries, transfer certificates, bus passes, and parent appointments.',
      meta: '+91 480 282 5678 • 8:30 AM – 4:00 PM (Mon–Sat)',
      icon: 'office',
      keywords:
        'office desk phone contact email address koodalmanikyam road fee structure hours appointment',
    },
  ];

  private readonly searchableEntries: SchoolSearchEntry[] = [
    ...this.campusCards.map((card) => ({
      id: card.id,
      targetId: card.id,
      category: card.category,
      title: card.title,
      summary: card.description,
      keywords: card.keywords,
    })),
    {
      id: 'timings',
      targetId: 'timings',
      category: 'Timings',
      title: 'School & Kindergarten Timings',
      summary:
        'Regular classes run 8:45 AM – 3:15 PM (Mon–Fri); Kindergarten runs 9:00 AM – 12:45 PM; Office hours 8:30 AM – 4:00 PM.',
      keywords: 'timing schedule hours bell monday friday saturday kindergarten morning',
    },
    {
      id: 'notices',
      targetId: 'notices',
      category: 'Notices',
      title: 'School Notice Board & Circulars',
      summary:
        'Admissions 2026–27 forms, bus pass renewals, Science Exhibition, Robotics Club & Sports House Trials.',
      keywords: 'notice circular event announcement exhibition club sports',
    },
    {
      id: 'campus-life',
      targetId: 'campus-life',
      category: 'Campus',
      title: 'Life at ABC Campus Photo Gallery',
      summary:
        'View photos of the courtyard, smart classrooms, STEM robotics laboratories, library, and sports grounds.',
      keywords: 'photo gallery images campus building courtyard playground',
    },
    {
      id: 'contact-footer',
      targetId: 'contact',
      category: 'Contact',
      title: 'Campus Address & Phone',
      summary:
        'Koodalmanikyam Road, Irinjalakuda, Thrissur, Kerala 680121 • +91 480 282 5678 • info@abcpublicschool.edu.in',
      keywords: 'address location map pin 680121 phone number email contact irinjalakuda',
    },
  ];

  readonly activeSlide = signal(0);
  readonly slideshowPaused = signal(false);
  readonly failedVideos = signal<Record<string, boolean>>({});
  readonly searchQuery = signal('');
  readonly searchOpen = signal(false);
  readonly highlightedId = signal<string | null>(null);

  private highlightTimer: ReturnType<typeof setTimeout> | null = null;
  private slideshowTimer: ReturnType<typeof setInterval> | null = null;

  readonly searchResults = computed<SchoolSearchEntry[]>(() => {
    const raw = this.searchQuery().trim().toLowerCase();
    if (!raw) {
      return [];
    }
    const terms = raw.split(/\s+/).filter((t) => t.length > 0);

    return this.searchableEntries
      .map((entry) => {
        const haystack =
          `${entry.title} ${entry.category} ${entry.summary} ${entry.keywords}`.toLowerCase();
        if (!terms.every((term) => haystack.includes(term))) {
          return null;
        }
        const titleBoost = entry.title.toLowerCase().includes(raw) ? 2 : 0;
        return { entry, score: titleBoost + 1 };
      })
      .filter((item): item is { entry: SchoolSearchEntry; score: number } => item !== null)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.entry);
  });

  ngOnInit(): void {
    this.startSlideshow();
  }

  private startSlideshow(): void {
    this.stopSlideshow();
    this.slideshowTimer = setInterval(() => {
      if (!this.slideshowPaused()) {
        this.activeSlide.update((idx) => (idx + 1) % this.heroSlides.length);
      }
    }, 7500);
  }

  private stopSlideshow(): void {
    if (this.slideshowTimer) {
      clearInterval(this.slideshowTimer);
      this.slideshowTimer = null;
    }
  }

  prevSlide(): void {
    this.activeSlide.update(
      (idx) => (idx - 1 + this.heroSlides.length) % this.heroSlides.length
    );
  }

  nextSlide(): void {
    this.activeSlide.update((idx) => (idx + 1) % this.heroSlides.length);
  }

  goToSlide(index: number): void {
    this.activeSlide.set(index);
  }

  togglePause(): void {
    this.slideshowPaused.update((paused) => !paused);
  }

  markVideoFailed(slideId: string): void {
    this.failedVideos.update((prev) => ({ ...prev, [slideId]: true }));
  }

  onQueryChange(value: string): void {
    this.searchQuery.set(value);
    this.searchOpen.set(value.trim().length > 0);
  }

  onSearchFocus(): void {
    if (this.searchQuery().trim().length > 0) {
      this.searchOpen.set(true);
    }
  }

  submitSearch(): void {
    const results = this.searchResults();
    if (results.length > 0) {
      this.jumpToSection(results[0].targetId);
    } else if (this.searchQuery().trim().length > 0) {
      this.searchOpen.set(true);
    }
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.searchOpen.set(false);
  }

  closeSearchDropdown(): void {
    this.searchOpen.set(false);
  }

  jumpToSection(targetId: string): void {
    this.searchOpen.set(false);
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      this.highlightedId.set(targetId);
      if (this.highlightTimer) {
        clearTimeout(this.highlightTimer);
      }
      this.highlightTimer = setTimeout(() => {
        this.highlightedId.set(null);
      }, 1800);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const wrapper = this.searchWrapper?.nativeElement;
    if (wrapper && event.target instanceof Node && !wrapper.contains(event.target)) {
      this.searchOpen.set(false);
    }
  }

  ngOnDestroy(): void {
    this.stopSlideshow();
    if (this.highlightTimer) {
      clearTimeout(this.highlightTimer);
      this.highlightTimer = null;
    }
  }
}
