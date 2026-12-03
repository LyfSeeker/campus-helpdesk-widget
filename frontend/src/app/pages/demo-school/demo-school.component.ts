import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChild,
  ViewChildren,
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

interface HeartPillar {
  id: string;
  num: string;
  color: string;
  title: string;
  description: string;
  imageUrl: string;
}

interface AcademicWing {
  id: string;
  title: string;
  description: string;
  links: { label: string; targetId: string }[];
  imageUrl: string;
  keywords: string;
}

interface CounterStat {
  id: string;
  target: number;
  suffix: string;
  label: string;
}

interface HeroSlide {
  id: string;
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
  department: string;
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
            <span class="strip-accent">Admissions Open 2026–27</span>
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
            <a href="#heart">Values</a>
            <a href="#facilities">Academics</a>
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

      <!-- Landing Hero with Background School Video Slideshow -->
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
                <img class="hero-fallback-img" [src]="slide.posterUrl" alt="" />
              }
            </div>
          }
          <div class="hero-scrim"></div>
        </div>

        <div class="container hero-grid">
          <div class="hero-copy">
            <div class="hero-kicker">
              <span class="kicker-rule"></span>
              <span>CBSE Affiliated • Koodalmanikyam Road, Irinjalakuda</span>
            </div>
            <h1>Empowering Young Minds in the Heart of Irinjalakuda</h1>
            <p class="hero-desc">
              ABC Public School offers holistic CBSE education from Kindergarten to Senior Secondary
              on Koodalmanikyam Road, combining modern laboratories, strong academic values, and
              vibrant campus life.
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
                <strong>{{ heroBusCount() }} Routes</strong>
                <span>District School Buses</span>
              </div>
              <div class="stat-divider" aria-hidden="true"></div>
              <div class="stat-item">
                <strong>{{ heroBookCount().toLocaleString('en-IN') }}+</strong>
                <span>Library Volumes</span>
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

      <!-- School Ticker Ribbon -->
      <div class="campus-ticker" aria-hidden="true">
        <div class="ticker-track">
          <span>CBSE Affiliation 930012</span><span class="ticker-sep">★</span>
          <span>Admissions Open 2026–27 (Nursery – Class IX &amp; XI)</span><span class="ticker-sep">★</span>
          <span>14 School Bus Routes Across Thrissur District</span><span class="ticker-sep">★</span>
          <span>12,000+ Volume Library &amp; Reading Hall</span><span class="ticker-sep">★</span>
          <span>Physics, Chemistry, Biology &amp; Robotics Labs</span><span class="ticker-sep">★</span>
          <span>CBSE Affiliation 930012</span><span class="ticker-sep">★</span>
          <span>Admissions Open 2026–27 (Nursery – Class IX &amp; XI)</span><span class="ticker-sep">★</span>
          <span>14 School Bus Routes Across Thrissur District</span><span class="ticker-sep">★</span>
          <span>12,000+ Volume Library &amp; Reading Hall</span><span class="ticker-sep">★</span>
          <span>Physics, Chemistry, Biology &amp; Robotics Labs</span><span class="ticker-sep">★</span>
        </div>
      </div>

      <!-- Section 1: Animated Count-Up Numbers Strip -->
      <section #revealEl data-reveal="stats" id="stats-band" class="numbers-band">
        <div class="container numbers-grid">
          @for (stat of counterStats; track stat.id; let i = $index) {
            <div
              class="number-col reveal-item"
              [class.is-visible]="visibleSections()['stats']"
              [style.transitionDelay]="i * 90 + 'ms'"
            >
              <div class="number-value">
                {{ statCounts()[stat.id].toLocaleString('en-IN') }}{{ stat.suffix }}
              </div>
              <div class="number-label">{{ stat.label }}</div>
            </div>
          }
        </div>
      </section>

      <!-- Section 2: "A School with a BIG Heart" Style Interactive Pillars -->
      <section #revealEl data-reveal="heart" id="heart" class="heart-section">
        <div class="container heart-grid">
          <div class="reveal-item" [class.is-visible]="visibleSections()['heart']">
            <h2 class="heart-heading">
              <span>Holistic Education</span>
              <strong>with a BIG Heart</strong>
            </h2>

            <div class="pillar-list">
              @for (pillar of heartPillars; track pillar.id; let i = $index) {
                <button
                  type="button"
                  class="pillar-btn"
                  [class.pillar-active]="activePillar() === i"
                  (click)="selectPillar(i)"
                >
                  <span class="pillar-bar" [style.backgroundColor]="pillar.color"></span>
                  <div class="pillar-text">
                    <div class="pillar-num">{{ pillar.num }}</div>
                    <div class="pillar-title">{{ pillar.title }}</div>
                    @if (activePillar() === i) {
                      <p class="pillar-desc">{{ pillar.description }}</p>
                    }
                  </div>
                </button>
              }
            </div>
          </div>

          <div
            class="heart-photo-frame reveal-item delay-2"
            [class.is-visible]="visibleSections()['heart']"
          >
            @for (pillar of heartPillars; track pillar.id; let i = $index) {
              <img
                [src]="pillar.imageUrl"
                [alt]="pillar.title"
                class="heart-photo"
                [class.photo-active]="activePillar() === i"
              />
            }
          </div>
        </div>
      </section>

      <!-- Section 3: Holistic Learning & Academics (4-Color Bar + Clean 4 Columns) -->
      <section #revealEl data-reveal="academics" id="facilities" class="academics-section">
        <div class="container">
          <div
            class="academics-head reveal-item"
            [class.is-visible]="visibleSections()['academics']"
          >
            <div class="academics-kicker">HOLISTIC LEARNING</div>
            <h2 class="academics-title">Nurturing Independent &amp; Future-Ready Thinkers</h2>
          </div>

          <!-- Signature 4-Color Spectrum Divider -->
          <div
            class="spectrum-bar reveal-item delay-1"
            [class.is-visible]="visibleSections()['academics']"
            aria-hidden="true"
          >
            <span class="seg-yellow"></span>
            <span class="seg-red"></span>
            <span class="seg-blue"></span>
            <span class="seg-green"></span>
          </div>

          <div class="wings-grid">
            @for (wing of academicWings; track wing.id; let i = $index) {
              <article
                [id]="wing.id"
                class="wing-col reveal-item"
                [class.is-visible]="visibleSections()['academics']"
                [class.section-highlight]="highlightedId() === wing.id"
                [style.transitionDelay]="i * 100 + 'ms'"
              >
                <h3>{{ wing.title }}</h3>
                <p>{{ wing.description }}</p>
                <div class="wing-links">
                  @for (lnk of wing.links; track lnk.label) {
                    <a (click)="scrollToTarget(lnk.targetId)" href="javascript:void(0)">
                      {{ lnk.label }} <span>↗</span>
                    </a>
                  }
                </div>
                <div class="wing-photo-wrap">
                  <img [src]="wing.imageUrl" [alt]="wing.title" loading="lazy" />
                </div>
              </article>
            }
          </div>
        </div>
      </section>

      <!-- Section 4: Campus Life Gallery, Transport, Office & Notice Board -->
      <section
        #revealEl
        data-reveal="campus"
        id="campus-life"
        class="campus-life-section"
        [class.section-highlight]="highlightedId() === 'campus-life'"
      >
        <div class="container">
          <div
            class="academics-head reveal-item"
            [class.is-visible]="visibleSections()['campus']"
          >
            <div class="academics-kicker">CAMPUS LIFE &amp; CIRCULARS</div>
            <h2 class="academics-title">Around the Irinjalakuda Campus</h2>
          </div>

          <div class="campus-split">
            <div
              class="gallery-grid reveal-item delay-1"
              [class.is-visible]="visibleSections()['campus']"
            >
              @for (photo of campusGallery; track photo.id) {
                <figure class="gallery-card">
                  <div class="gallery-img-wrap">
                    <img [src]="photo.imageUrl" [alt]="photo.title" loading="lazy" />
                  </div>
                  <figcaption>
                    <strong>{{ photo.title }}</strong>
                    <span>{{ photo.subtitle }}</span>
                  </figcaption>
                </figure>
              }
            </div>

            <div class="side-stack reveal-item delay-2" [class.is-visible]="visibleSections()['campus']">
              <aside
                id="notices"
                class="notice-board"
                [class.section-highlight]="highlightedId() === 'notices'"
              >
                <div class="notice-kicker">Official Circulars</div>
                <h3>School Notice Board</h3>
                <ul class="notice-list">
                  @for (notice of schoolNotices; track notice.title) {
                    <li>
                      <div class="notice-meta">
                        <span>{{ notice.date }}</span>
                        <span>{{ notice.department }}</span>
                      </div>
                      <p>{{ notice.title }}</p>
                    </li>
                  }
                </ul>
              </aside>

              <aside
                id="office"
                class="office-desk"
                [class.section-highlight]="highlightedId() === 'office'"
              >
                <div class="notice-kicker">Transport &amp; Helpdesk</div>
                <h3>Parent Office &amp; Bus Network</h3>
                <p id="transport" [class.section-highlight]="highlightedId() === 'transport'">
                  14 buses serve Irinjalakuda, Chalakudy, Kodungallur, Mala &amp; Thrissur town.
                  Campus desk is open Mon–Sat, 8:30 AM – 4:00 PM at +91 480 282 5678.
                </p>
              </aside>
            </div>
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
      /* Normal Website Search */
      .site-search { position: relative; width: 265px; flex-shrink: 0; }
      .search-bar { display: flex; align-items: center; gap: 8px; background: #f3f4f6; border: 1px solid #d1d5db; border-radius: 999px; padding: 6px 12px; }
      .search-bar:focus-within { background: #fff; border-color: #1d4ed8; box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14); }
      .search-icon { width: 15px; height: 15px; color: #64748b; flex-shrink: 0; }
      .search-input { border: 0; background: transparent; outline: none; width: 100%; font-size: 13.25px; color: #0f172a; font-family: inherit; }
      .search-input::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }
      .search-clear { border: 0; background: #e5e7eb; color: #334155; width: 18px; height: 18px; border-radius: 50%; font-size: 13px; cursor: pointer; display: grid; place-items: center; padding: 0; }
      .search-dropdown { position: absolute; top: calc(100% + 8px); right: 0; width: min(360px, 90vw); background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 18px 38px rgba(15, 23, 42, 0.16); overflow: hidden; z-index: 40; }
      .dropdown-meta { padding: 8px 14px; font-size: 11px; font-weight: 700; color: #64748b; background: #f8fafc; border-bottom: 1px solid #e2e8f0; text-transform: uppercase; }
      .search-item { width: 100%; text-align: left; border: 0; border-bottom: 1px solid #f1f5f9; background: #fff; padding: 11px 14px; cursor: pointer; display: block; font-family: inherit; }
      .search-item:hover { background: #eff6ff; }
      .item-cat { display: block; font-size: 10.5px; font-weight: 700; color: #1d4ed8; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 2px; }
      .item-title { font-size: 13.5px; font-weight: 600; color: #0f172a; }
      .item-summary { font-size: 12px; color: #475569; }
      .search-empty { padding: 16px 14px; font-size: 13px; color: #334155; display: flex; flex-direction: column; gap: 4px; }
      .search-empty span { font-size: 12px; color: #64748b; }

      /* Landing Hero */
      .hero { position: relative; overflow: hidden; padding: 66px 0; background: #0b1d45; color: #fff; }
      .hero-media-layer { position: absolute; inset: 0; z-index: 0; }
      .hero-slide { position: absolute; inset: 0; opacity: 0; transition: opacity 1s ease; }
      .hero-slide.slide-active { opacity: 1; }
      .hero-video, .hero-fallback-img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .hero-fallback-img { animation: softZoom 12s ease-in-out infinite alternate; }
      .hero-scrim { position: absolute; inset: 0; background: linear-gradient(105deg, rgba(10, 24, 58, 0.9) 0%, rgba(14, 34, 78, 0.72) 55%, rgba(10, 24, 58, 0.54) 100%); }
      .hero-grid { position: relative; z-index: 2; display: grid; grid-template-columns: 1.2fr 0.92fr; gap: 36px; align-items: center; }
      .hero-copy { animation: fadeUpIn 0.7s ease both; }
      .hero-kicker { display: flex; align-items: center; gap: 10px; font-size: 12.5px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #fcd34d; margin-bottom: 14px; }
      .kicker-rule { width: 28px; height: 2px; background: #f59e0b; display: inline-block; }
      .hero h1 { margin: 0 0 14px; font-size: 38px; letter-spacing: -0.025em; line-height: 1.14; color: #fff; text-shadow: 0 2px 14px rgba(0, 0, 0, 0.25); }
      .hero-desc { margin: 0 0 24px; font-size: 15.5px; line-height: 1.65; color: #e2e8f0; }
      .hero-actions { display: flex; gap: 12px; flex-wrap: wrap; }
      .btn-primary, .btn-secondary { display: inline-block; padding: 11px 22px; border-radius: 8px; font-size: 14px; font-weight: 600; text-decoration: none; transition: transform 0.16s, background-color 0.16s; }
      .btn-primary { background: #f59e0b; color: #0b1d45; }
      .btn-primary:hover { background: #fbbf24; transform: translateY(-2px); }
      .btn-secondary { background: rgba(255, 255, 255, 0.14); color: #fff; border: 1px solid rgba(255, 255, 255, 0.35); }
      .btn-secondary:hover { background: rgba(255, 255, 255, 0.22); transform: translateY(-2px); }
      .hero-stats { margin-top: 26px; padding-top: 18px; border-top: 1px solid rgba(255, 255, 255, 0.2); display: flex; align-items: center; gap: 22px; flex-wrap: wrap; }
      .stat-item { display: flex; flex-direction: column; }
      .stat-item strong { font-size: 17px; color: #fff; font-variant-numeric: tabular-nums; }
      .stat-item span { font-size: 12px; color: #cbd5e1; }
      .stat-divider { width: 1px; height: 28px; background: rgba(255, 255, 255, 0.25); }

      .hero-card { animation: fadeUpIn 0.85s ease 0.12s both; background: rgba(255, 255, 255, 0.96); color: #0f172a; border-top: 4px solid #f59e0b; border-radius: 14px; padding: 24px; box-shadow: 0 20px 44px rgba(8, 18, 42, 0.34); }
      .hero-card-head { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; padding-bottom: 14px; border-bottom: 1px solid #e2e8f0; }
      .mini-crest { width: 40px; height: 40px; }
      .hero-card-head h3 { margin: 0; font-size: 16.5px; color: #0b1d45; }
      .hero-card-head span { font-size: 12.25px; color: #64748b; }
      .snapshot-list { margin: 0; display: flex; flex-direction: column; gap: 11px; }
      .snapshot-row { display: grid; grid-template-columns: 116px 1fr; gap: 10px; font-size: 13.5px; line-height: 1.45; }
      .snapshot-row dt { font-weight: 600; color: #0b1d45; }
      .snapshot-row dd { margin: 0; color: #475569; }

      /* Count-Up School Numbers Strip */
      .numbers-band { background: #fff; border-bottom: 1px solid #e5e7eb; padding: 42px 0; }
      .numbers-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; text-align: center; }
      .number-col { padding: 8px 12px; border-right: 1px solid #e5e7eb; }
      .number-col:last-child { border-right: 0; }
      .number-value { font-size: 38px; font-weight: 800; letter-spacing: -0.03em; color: #0b1d45; font-variant-numeric: tabular-nums; line-height: 1.1; }
      .number-label { margin-top: 6px; font-size: 13px; font-weight: 500; color: #475569; }

      /* Bis-Style Heart Section */
      .heart-section { background: #f8f8f6; padding: 72px 0; }
      .heart-grid { display: grid; grid-template-columns: 0.92fr 1.08fr; gap: 52px; align-items: center; }
      .heart-heading { margin: 0 0 30px; font-size: 38px; line-height: 1.14; color: #1e293b; letter-spacing: -0.02em; }
      .heart-heading span { display: block; font-weight: 400; color: #334155; }
      .heart-heading strong { display: block; font-weight: 800; color: #0b1d45; }
      .pillar-list { display: flex; flex-direction: column; gap: 20px; }
      .pillar-btn { width: 100%; border: 0; background: transparent; padding: 4px 0; text-align: left; display: flex; align-items: stretch; gap: 18px; cursor: pointer; font-family: inherit; }
      .pillar-bar { width: 5px; border-radius: 3px; flex-shrink: 0; opacity: 0.72; transition: opacity 0.2s, transform 0.2s; }
      .pillar-btn.pillar-active .pillar-bar, .pillar-btn:hover .pillar-bar { opacity: 1; transform: scaleY(1.04); }
      .pillar-num { font-size: 22px; font-weight: 300; color: #475569; line-height: 1; margin-bottom: 4px; }
      .pillar-title { font-size: 17px; font-weight: 700; color: #1e293b; }
      .pillar-desc { margin: 8px 0 0; font-size: 14px; line-height: 1.6; color: #475569; animation: fadeUpIn 0.32s ease; }

      .heart-photo-frame { position: relative; height: 430px; overflow: hidden; border-radius: 6px; background: #e2e8f0; box-shadow: 0 18px 42px rgba(15, 23, 42, 0.1); }
      .heart-photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transform: scale(1.03); transition: opacity 0.55s ease, transform 0.8s ease; }
      .heart-photo.photo-active { opacity: 1; transform: scale(1); }

      /* Holistic Learning 4-Color Bar Section */
      .academics-section { background: #fff; padding: 72px 0; }
      .academics-head { margin-bottom: 24px; }
      .academics-kicker { font-size: 12px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #475569; margin-bottom: 8px; }
      .academics-title { margin: 0; font-size: 32px; font-weight: 700; letter-spacing: -0.02em; color: #111827; }

      .spectrum-bar { display: grid; grid-template-columns: repeat(4, 1fr); height: 6px; width: 100%; margin-bottom: 28px; }
      .seg-yellow { background: #eab308; }
      .seg-red { background: #dc2626; }
      .seg-blue { background: #1e3a8a; }
      .seg-green { background: #059669; }

      .wings-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 26px; }
      .wing-col { display: flex; flex-direction: column; }
      .wing-col h3 { margin: 0 0 10px; font-size: 18px; font-weight: 600; color: #111827; line-height: 1.3; }
      .wing-col p { margin: 0 0 14px; font-size: 13.75px; line-height: 1.58; color: #4b5563; flex: 1 0 auto; }
      .wing-links { display: flex; flex-direction: column; gap: 5px; margin-bottom: 18px; }
      .wing-links a { font-size: 13.5px; font-weight: 600; color: #059669; text-decoration: none; display: inline-flex; align-items: center; gap: 4px; }
      .wing-links a:hover { color: #047857; text-decoration: underline; }
      .wing-photo-wrap { height: 172px; overflow: hidden; border-radius: 4px; background: #f1f5f9; }
      .wing-photo-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.5s ease; }
      .wing-col:hover .wing-photo-wrap img { transform: scale(1.06); }

      /* Campus Life & Notice Board */
      .campus-life-section { background: #f8f7f3; padding: 68px 0; border-top: 1px solid #e5e7eb; }
      .campus-split { display: grid; grid-template-columns: 1.35fr 0.85fr; gap: 24px; align-items: start; }
      .gallery-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
      .gallery-card { margin: 0; background: #fff; border: 1px solid #e5e7eb; border-radius: 6px; overflow: hidden; transition: transform 0.25s ease; }
      .gallery-card:hover { transform: translateY(-3px); }
      .gallery-img-wrap { overflow: hidden; height: 168px; }
      .gallery-card img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.45s ease; }
      .gallery-card:hover img { transform: scale(1.05); }
      .gallery-card figcaption { padding: 11px 14px; display: flex; flex-direction: column; gap: 2px; }
      .gallery-card strong { font-size: 14px; color: #0b1d45; }
      .gallery-card span { font-size: 12px; color: #64748b; }

      .side-stack { display: flex; flex-direction: column; gap: 18px; }
      .notice-board, .office-desk { background: #fff; border: 1px solid #e5e7eb; border-top: 4px solid #0b1d45; border-radius: 6px; padding: 20px; }
      .office-desk { border-top-color: #eab308; }
      .notice-kicker { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #b45309; letter-spacing: 0.08em; }
      .notice-board h3, .office-desk h3 { margin: 4px 0 12px; font-size: 18px; color: #0b1d45; }
      .office-desk p { margin: 0; font-size: 13.75px; line-height: 1.6; color: #475569; }
      .notice-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
      .notice-list li { padding-left: 12px; border-left: 3px solid #eab308; transition: transform 0.15s; }
      .notice-list li:hover { transform: translateX(3px); }
      .notice-meta { display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 700; color: #1d4ed8; margin-bottom: 2px; }
      .notice-list p { margin: 0; font-size: 13.25px; line-height: 1.45; color: #1e293b; }

      .section-highlight { outline: 3px solid #1d4ed8 !important; outline-offset: 3px; }

      @media (max-width: 960px) {
        .hero-grid, .heart-grid, .campus-split, .wings-grid { grid-template-columns: 1fr; }
        .numbers-grid { grid-template-columns: repeat(2, 1fr); }
        .number-col { border-right: 0; border-bottom: 1px solid #e5e7eb; padding-bottom: 14px; }
        .heart-photo-frame { height: 320px; }
        .hero h1 { font-size: 29px; }
      }

      @media (max-width: 600px) {
        .site-search { width: 100%; order: 3; }
        .gallery-grid, .snapshot-row, .numbers-grid { grid-template-columns: 1fr; }
        .search-dropdown { left: 0; right: 0; width: 100%; }
      }
    `,
  ],
})
export class DemoSchoolComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('searchWrapper') searchWrapper?: ElementRef<HTMLElement>;
  @ViewChildren('revealEl') revealElements?: QueryList<ElementRef<HTMLElement>>;

  readonly heroSlides: HeroSlide[] = [
    {
      id: 'classroom',
      videoUrl: 'https://assets.mixkit.co/videos/35954/35954-720.mp4',
      posterUrl: '/assets/real-classroom.jpg',
    },
    {
      id: 'library',
      videoUrl: 'https://assets.mixkit.co/videos/21589/21589-720.mp4',
      posterUrl: '/assets/photo-studyhall.jpg',
    },
    {
      id: 'campus-walk',
      videoUrl: 'https://assets.mixkit.co/videos/4519/4519-720.mp4',
      posterUrl: '/assets/real-sports.jpg',
    },
    {
      id: 'morning-arrival',
      videoUrl: 'https://assets.mixkit.co/videos/5886/5886-720.mp4',
      posterUrl: '/assets/photo-books.jpg',
    },
  ];

  readonly counterStats: CounterStat[] = [
    { id: 'years', target: 22, suffix: '+', label: 'Years in Thrissur Since 2004' },
    { id: 'students', target: 1450, suffix: '+', label: 'Students Enrolled (KG – XII)' },
    { id: 'books', target: 12000, suffix: '+', label: 'Volumes in Central Library' },
    { id: 'buses', target: 14, suffix: '', label: 'GPS Campus Bus Routes' },
  ];

  readonly heartPillars: HeartPillar[] = [
    {
      id: 'child',
      num: '01',
      color: '#eab308',
      title: 'Child at the Centre',
      description:
        'Creating a warm Kindergarten through Senior Secondary environment where every student is known, guided personally, and encouraged to ask questions.',
      imageUrl: '/assets/photo-early-years.jpg',
    },
    {
      id: 'community',
      num: '02',
      color: '#dc2626',
      title: 'Rooted Community & Faculty',
      description:
        'Committed CBSE faculty mentoring young learners across Irinjalakuda, Chalakudy, Kodungallur & Thrissur with strong values and discipline.',
      imageUrl: '/assets/photo-india-students.jpg',
    },
    {
      id: 'discovery',
      num: '03',
      color: '#1e3a8a',
      title: 'Hands-On Science & Inquiry',
      description:
        'Learning through experimentation in Physics, Chemistry, Biology, Computer Science, and Robotics laboratories rather than rote memorization.',
      imageUrl: '/assets/photo-lab.jpg',
    },
    {
      id: 'safe-travel',
      num: '04',
      color: '#059669',
      title: 'Safe Travel & Daily Care',
      description:
        '14 GPS-tracked school buses with trained attendants and an on-campus infirmary team looking after every child from doorstep to classroom.',
      imageUrl: '/assets/photo-bus.jpg',
    },
  ];

  readonly academicWings: AcademicWing[] = [
    {
      id: 'admissions',
      title: 'Foundation & Primary Years',
      description:
        'Play-way Kindergarten and strong Primary foundation in Languages, Numeracy & Environmental Studies. Applications open every January.',
      links: [
        { label: 'Admissions 2026–27', targetId: 'office' },
        { label: 'Kindergarten Timings', targetId: 'timings' },
      ],
      imageUrl: '/assets/photo-early-years.jpg',
      keywords:
        'admission apply registration january nursery kg class 1 primary birth certificate tc report card',
    },
    {
      id: 'curriculum',
      title: 'Middle & Senior Secondary',
      description:
        'CBSE Affiliation No. 930012 delivering NCERT Science & Commerce pathways from Class VI to Class XII with dedicated board guidance.',
      links: [
        { label: 'CBSE Affiliation 930012', targetId: 'office' },
        { label: 'School Schedule', targetId: 'timings' },
      ],
      imageUrl: '/assets/photo-books.jpg',
      keywords:
        'cbse syllabus ncert affiliation 930012 middle secondary senior science commerce fee',
    },
    {
      id: 'labs',
      title: 'STEM & Innovation Labs',
      description:
        'Interactive digital classrooms paired with Physics, Chemistry, Biology laboratories and two Computer & Robotics innovation spaces.',
      links: [
        { label: 'Science Laboratories', targetId: 'campus-life' },
        { label: 'Upcoming Exhibitions', targetId: 'notices' },
      ],
      imageUrl: '/assets/photo-lab.jpg',
      keywords:
        'stem science lab physics chemistry biology computer robotics smart classroom',
    },
    {
      id: 'sports',
      title: 'Sports, Library & Auditorium',
      description:
        '12,000+ book reading hall, outdoor basketball court, full-size football ground, indoor auditorium, and trained medical infirmary.',
      links: [
        { label: '12,000+ Volume Library', targetId: 'campus-life' },
        { label: '14 Bus Routes', targetId: 'transport' },
      ],
      imageUrl: '/assets/real-sports.jpg',
      keywords:
        'library books reading sports football basketball auditorium infirmary bus transport',
    },
  ];

  readonly campusGallery: CampusGalleryItem[] = [
    {
      id: 'library-hall',
      title: 'Central Reading Hall',
      subtitle: '12,000+ Volumes & Study Desks',
      imageUrl: '/assets/photo-studyhall.jpg',
    },
    {
      id: 'classrooms',
      title: 'Bright School Classrooms',
      subtitle: 'Learning Spaces for KG – Class XII',
      imageUrl: '/assets/real-classroom.jpg',
    },
    {
      id: 'student-life',
      title: 'Students & Mentors',
      subtitle: 'Thrissur District Community Since 2004',
      imageUrl: '/assets/photo-india-students.jpg',
    },
    {
      id: 'school-buses',
      title: 'District Transport Network',
      subtitle: '14 Routes Across Irinjalakuda & Chalakudy',
      imageUrl: '/assets/photo-bus.jpg',
    },
  ];

  readonly schoolNotices: SchoolNotice[] = [
    {
      date: 'January 2026',
      department: 'Admissions',
      title: 'Application forms open for Nursery to Class IX and Class XI (2026–27).',
    },
    {
      date: 'Mon–Sat',
      department: 'Office Desk',
      title: 'Campus admission desk open 8:30 AM to 4:00 PM at Irinjalakuda main block.',
    },
    {
      date: 'Transport',
      department: 'Bus Routes',
      title: 'Bus pass renewals active for Irinjalakuda, Chalakudy, Kodungallur & Thrissur.',
    },
    {
      date: 'Activities',
      department: 'Clubs & Sports',
      title: 'Registrations open for Science Exhibition, Robotics Club & Sports Trials.',
    },
  ];

  private readonly searchableEntries: SchoolSearchEntry[] = [
    ...this.academicWings.map((w) => ({
      id: w.id,
      targetId: w.id,
      category: 'Academics',
      title: w.title,
      summary: w.description,
      keywords: w.keywords,
    })),
    {
      id: 'transport',
      targetId: 'transport',
      category: 'Transport',
      title: '14 GPS School Bus Routes',
      summary:
        'Buses serve Irinjalakuda, Chalakudy, Kodungallur, Mala & Thrissur town with trained attendants.',
      keywords: 'bus transport route chalakudy kodungallur mala thrissur irinjalakuda',
    },
    {
      id: 'office',
      targetId: 'office',
      category: 'Office',
      title: 'Parent Helpdesk & Office Hours',
      summary: 'Open Mon–Sat, 8:30 AM – 4:00 PM on Koodalmanikyam Road • +91 480 282 5678.',
      keywords: 'office fee tc transfer certificate contact hours appointment',
    },
    {
      id: 'timings',
      targetId: 'timings',
      category: 'Timings',
      title: 'School & Kindergarten Timings',
      summary:
        'Regular classes 8:45 AM – 3:15 PM (Mon–Fri); Kindergarten 9:00 AM – 12:45 PM.',
      keywords: 'timing schedule hours bell morning kindergarten',
    },
    {
      id: 'notices',
      targetId: 'notices',
      category: 'Notices',
      title: 'School Notice Board & Circulars',
      summary: 'Admissions 2026–27 forms, bus passes, Science Exhibition & Sports Trials.',
      keywords: 'notice circular event exhibition club sports',
    },
    {
      id: 'contact',
      targetId: 'contact',
      category: 'Contact',
      title: 'Campus Address & Email',
      summary:
        'Koodalmanikyam Road, Irinjalakuda, Thrissur, Kerala 680121 • info@abcpublicschool.edu.in',
      keywords: 'address location 680121 phone email irinjalakuda',
    },
  ];

  readonly activeSlide = signal(0);
  readonly activePillar = signal(0);
  readonly failedVideos = signal<Record<string, boolean>>({});
  readonly searchQuery = signal('');
  readonly searchOpen = signal(false);
  readonly highlightedId = signal<string | null>(null);
  readonly visibleSections = signal<Record<string, boolean>>({});
  readonly statCounts = signal<Record<string, number>>({
    years: 0,
    students: 0,
    books: 0,
    buses: 0,
  });
  readonly heroBusCount = signal(0);
  readonly heroBookCount = signal(0);

  private statsAnimated = false;
  private observer: IntersectionObserver | null = null;
  private rafIds: number[] = [];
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
        const boost = entry.title.toLowerCase().includes(raw) ? 2 : 0;
        return { entry, score: boost + 1 };
      })
      .filter((item): item is { entry: SchoolSearchEntry; score: number } => item !== null)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.entry);
  });

  ngOnInit(): void {
    this.slideshowTimer = setInterval(() => {
      this.activeSlide.update((idx) => (idx + 1) % this.heroSlides.length);
    }, 7500);

    // Animate hero stat numbers softly on first paint
    this.animateNumber(14, 900, (val) => this.heroBusCount.set(val));
    this.animateNumber(12000, 1200, (val) => this.heroBookCount.set(val));
  }

  ngAfterViewInit(): void {
    if (typeof IntersectionObserver === 'undefined') {
      this.revealAllSections();
      this.triggerStatsCountUp();
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }
          const key = (entry.target as HTMLElement).dataset['reveal'];
          if (key) {
            this.visibleSections.update((prev) => ({ ...prev, [key]: true }));
            if (key === 'stats' && !this.statsAnimated) {
              this.triggerStatsCountUp();
            }
          }
          this.observer?.unobserve(entry.target);
        }
      },
      { threshold: 0.14 }
    );

    this.revealElements?.forEach((ref) => {
      this.observer?.observe(ref.nativeElement);
    });
  }

  private revealAllSections(): void {
    this.visibleSections.set({ stats: true, heart: true, academics: true, campus: true });
  }

  private triggerStatsCountUp(): void {
    if (this.statsAnimated) {
      return;
    }
    this.statsAnimated = true;
    for (const stat of this.counterStats) {
      this.animateNumber(stat.target, 1400, (val) => {
        this.statCounts.update((prev) => ({ ...prev, [stat.id]: val }));
      });
    }
  }

  private animateNumber(target: number, durationMs: number, onTick: (val: number) => void): void {
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      onTick(Math.round(eased * target));
      if (progress < 1) {
        const id = requestAnimationFrame(step);
        this.rafIds.push(id);
      }
    };
    const id = requestAnimationFrame(step);
    this.rafIds.push(id);
  }

  selectPillar(index: number): void {
    this.activePillar.set(index);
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

  scrollToTarget(targetId: string): void {
    this.jumpToSection(targetId);
  }

  jumpToSection(targetId: string): void {
    this.searchOpen.set(false);
    this.revealAllSections();
    this.triggerStatsCountUp();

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
    this.observer?.disconnect();
    this.observer = null;
    for (const id of this.rafIds) {
      cancelAnimationFrame(id);
    }
    this.rafIds = [];
    if (this.slideshowTimer) {
      clearInterval(this.slideshowTimer);
      this.slideshowTimer = null;
    }
    if (this.highlightTimer) {
      clearTimeout(this.highlightTimer);
      this.highlightTimer = null;
    }
  }
}
