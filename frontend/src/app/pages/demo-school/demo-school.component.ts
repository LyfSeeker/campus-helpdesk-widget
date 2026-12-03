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

interface CampusFacilityItem {
  id: string;
  num: string;
  tabLabel: string;
  category: string;
  title: string;
  description: string;
  meta: string;
  highlights: string[];
  imageUrl: string;
  keywords: string;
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
            <a href="#admissions">Admissions</a>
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

      <!-- Full-Bleed Hero with Clean Automatic School Video Slideshow -->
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
                <strong>14 Routes</strong>
                <span>District School Buses</span>
              </div>
              <div class="stat-divider" aria-hidden="true"></div>
              <div class="stat-item">
                <strong>12,000+</strong>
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

      <!-- School Marquee Ribbon -->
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

      <!-- Creative Interactive Academics & Infrastructure Section -->
      <section id="facilities" class="section academic-bg">
        <div class="container">
          <div class="section-head">
            <div>
              <div class="editorial-kicker">Academics &amp; Infrastructure</div>
              <h2 class="section-title">Designed for Discovery, Discipline &amp; Growth</h2>
            </div>
            <p class="section-sub">
              Explore our learning spaces, admissions process, transport network, and campus desk.
            </p>
          </div>

          <!-- Numbered Interactive Spotlight Stage -->
          <div class="spotlight-tabs" role="tablist" aria-label="Campus pillars">
            @for (item of facilities; track item.id; let i = $index) {
              <button
                type="button"
                role="tab"
                class="spotlight-tab"
                [class.tab-active]="activeFacilityIndex() === i"
                [attr.aria-selected]="activeFacilityIndex() === i"
                (click)="selectFacility(i)"
              >
                <span class="tab-num">{{ item.num }}</span>
                <span>{{ item.tabLabel }}</span>
              </button>
            }
          </div>

          @if (activeFacility(); as current) {
            <div class="spotlight-stage" [attr.data-active]="current.id">
              <div class="spotlight-media">
                <img [src]="current.imageUrl" [alt]="current.title" class="spotlight-img" />
                <div class="spotlight-img-overlay">
                  <span>{{ current.meta }}</span>
                </div>
              </div>
              <div class="spotlight-body">
                <div class="spotlight-cat">{{ current.category }}</div>
                <h3>{{ current.title }}</h3>
                <p>{{ current.description }}</p>
                <ul class="spotlight-points">
                  @for (point of current.highlights; track point) {
                    <li>{{ point }}</li>
                  }
                </ul>
                <a href="#contact" class="spotlight-link">Connect with School Office →</a>
              </div>
            </div>
          }

          <!-- Animated Real-Photography Bento Showcase -->
          <div class="bento-grid">
            @for (item of facilities; track item.id; let i = $index) {
              <article
                [id]="item.id"
                class="photo-tile"
                [class.tile-wide]="i === 0"
                [class.tile-selected]="activeFacilityIndex() === i"
                [class.section-highlight]="highlightedId() === item.id"
                [style.animation-delay]="i * 70 + 'ms'"
                (click)="selectFacility(i)"
              >
                <img [src]="item.imageUrl" [alt]="item.title" loading="lazy" />
                <div class="tile-gold-bar"></div>
                <div class="tile-scrim"></div>
                <div class="tile-content">
                  <span class="tile-meta">{{ item.num }} • {{ item.category }}</span>
                  <h3>{{ item.title }}</h3>
                  <p>{{ item.description }}</p>
                </div>
              </article>
            }
          </div>
        </div>
      </section>

      <!-- Campus Life Photo Gallery & Notice Board -->
      <section
        id="campus-life"
        class="section campus-life-section"
        [class.section-highlight]="highlightedId() === 'campus-life'"
      >
        <div class="container">
          <div class="section-head">
            <div>
              <div class="editorial-kicker">Campus Gallery &amp; Circulars</div>
              <h2 class="section-title">Life at ABC Public School</h2>
            </div>
            <p class="section-sub">
              Everyday moments across classrooms, laboratories, reading halls, and sports courts.
            </p>
          </div>

          <div class="campus-split">
            <div class="gallery-grid">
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

            <aside
              id="notices"
              class="notice-board"
              [class.section-highlight]="highlightedId() === 'notices'"
            >
              <div class="notice-head">
                <span class="notice-kicker">Official Circulars</span>
                <h3>School Notice Board</h3>
              </div>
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
      .search-bar { display: flex; align-items: center; gap: 8px; background: #f4f1ea; border: 1px solid #d6cfc1; border-radius: 999px; padding: 6px 12px; }
      .search-bar:focus-within { background: #fff; border-color: #1d4ed8; box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14); }
      .search-icon { width: 15px; height: 15px; color: #64748b; flex-shrink: 0; }
      .search-input { border: 0; background: transparent; outline: none; width: 100%; font-size: 13.25px; color: #0f172a; font-family: inherit; }
      .search-input::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }
      .search-clear { border: 0; background: #e2dcd0; color: #334155; width: 18px; height: 18px; border-radius: 50%; font-size: 13px; cursor: pointer; display: grid; place-items: center; padding: 0; }
      .search-dropdown { position: absolute; top: calc(100% + 8px); right: 0; width: min(360px, 90vw); background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 18px 38px rgba(15, 23, 42, 0.16); overflow: hidden; z-index: 40; }
      .dropdown-meta { padding: 8px 14px; font-size: 11px; font-weight: 700; color: #64748b; background: #f8fafc; border-bottom: 1px solid #e2e8f0; text-transform: uppercase; }
      .search-item { width: 100%; text-align: left; border: 0; border-bottom: 1px solid #f1f5f9; background: #fff; padding: 11px 14px; cursor: pointer; display: block; font-family: inherit; }
      .search-item:hover { background: #eff6ff; }
      .item-cat { display: block; font-size: 10.5px; font-weight: 700; color: #1d4ed8; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 2px; }
      .item-title { font-size: 13.5px; font-weight: 600; color: #0f172a; }
      .item-summary { font-size: 12px; color: #475569; }
      .search-empty { padding: 16px 14px; font-size: 13px; color: #334155; display: flex; flex-direction: column; gap: 4px; }
      .search-empty span { font-size: 12px; color: #64748b; }

      /* Hero Video Slideshow */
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
      .stat-item strong { font-size: 17px; color: #fff; }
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

      /* Academics & Infrastructure Creative Section */
      .section { padding: 56px 0; }
      .academic-bg { background: linear-gradient(180deg, #fbf8f1 0%, #f5efe2 100%); border-bottom: 1px solid #e6decb; }
      .campus-life-section { background: #f3efe6; }
      .section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 24px; flex-wrap: wrap; }
      .editorial-kicker { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #b45309; margin-bottom: 4px; }
      .section-title { margin: 0; font-size: 27px; letter-spacing: -0.02em; color: #0b1d45; }
      .section-sub { margin: 0; max-width: 420px; font-size: 14px; line-height: 1.55; color: #475569; }

      /* Interactive Spotlight Stage */
      .spotlight-tabs { display: flex; gap: 8px; border-bottom: 2px solid #e5dccb; margin-bottom: 22px; overflow-x: auto; }
      .spotlight-tab { border: 0; border-bottom: 3px solid transparent; margin-bottom: -2px; background: transparent; padding: 10px 14px; font-family: inherit; font-size: 13.5px; font-weight: 600; color: #475569; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; transition: color 0.18s, border-color 0.18s; }
      .spotlight-tab:hover { color: #0b1d45; }
      .spotlight-tab.tab-active { color: #0b1d45; border-bottom-color: #d97706; }
      .tab-num { font-size: 11px; color: #b45309; font-weight: 700; }

      .spotlight-stage { display: grid; grid-template-columns: 1.08fr 1fr; background: #fff; border: 1px solid #e5dccb; border-radius: 16px; overflow: hidden; box-shadow: 0 14px 34px rgba(11, 29, 69, 0.08); margin-bottom: 28px; animation: fadeUpIn 0.35s ease; }
      .spotlight-media { position: relative; min-height: 310px; overflow: hidden; background: #0b1d45; }
      .spotlight-img { width: 100%; height: 100%; object-fit: cover; display: block; animation: softZoom 10s ease-in-out infinite alternate; }
      .spotlight-img-overlay { position: absolute; left: 0; right: 0; bottom: 0; padding: 16px 20px; background: linear-gradient(transparent, rgba(11, 29, 69, 0.85)); color: #fef3c7; font-size: 12.5px; font-weight: 600; }
      .spotlight-body { padding: 28px 30px; display: flex; flex-direction: column; justify-content: center; }
      .spotlight-cat { font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #b45309; margin-bottom: 6px; }
      .spotlight-body h3 { margin: 0 0 10px; font-size: 23px; color: #0b1d45; }
      .spotlight-body p { margin: 0 0 16px; font-size: 14.5px; line-height: 1.65; color: #475569; }
      .spotlight-points { margin: 0 0 18px; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 7px; font-size: 13.5px; color: #1e293b; }
      .spotlight-points li::before { content: "— "; color: #d97706; font-weight: 700; }
      .spotlight-link { font-size: 13.5px; font-weight: 700; color: #1d4ed8; text-decoration: none; align-self: flex-start; }
      .spotlight-link:hover { text-decoration: underline; }

      /* Asymmetric Photo Bento Mosaic */
      .bento-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
      .photo-tile { position: relative; height: 240px; border-radius: 14px; overflow: hidden; cursor: pointer; background: #0b1d45; animation: fadeUpIn 0.55s ease both; box-shadow: 0 8px 22px rgba(11, 29, 69, 0.1); transition: transform 0.25s ease, box-shadow 0.25s ease; }
      .photo-tile.tile-wide { grid-column: span 2; }
      .photo-tile:hover { transform: translateY(-4px); box-shadow: 0 16px 32px rgba(11, 29, 69, 0.18); }
      .photo-tile.tile-selected { outline: 3px solid #f59e0b; outline-offset: 2px; }
      .photo-tile img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.55s ease; }
      .photo-tile:hover img { transform: scale(1.07); }
      .tile-gold-bar { position: absolute; top: 0; left: 0; height: 3.5px; width: 0; background: #f59e0b; z-index: 3; transition: width 0.35s ease; }
      .photo-tile:hover .tile-gold-bar, .photo-tile.tile-selected .tile-gold-bar { width: 100%; }
      .tile-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(11, 29, 69, 0.15) 20%, rgba(11, 29, 69, 0.9) 100%); z-index: 1; }
      .tile-content { position: absolute; left: 0; right: 0; bottom: 0; padding: 18px 20px; z-index: 2; color: #fff; }
      .tile-meta { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #fcd34d; margin-bottom: 4px; }
      .tile-content h3 { margin: 0 0 5px; font-size: 17.5px; color: #fff; }
      .tile-content p { margin: 0; font-size: 12.75px; line-height: 1.45; color: #e2e8f0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

      /* Gallery & Notice Board */
      .campus-split { display: grid; grid-template-columns: 1.35fr 0.85fr; gap: 22px; align-items: start; }
      .gallery-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
      .gallery-card { margin: 0; background: #fff; border: 1px solid #e5dccb; border-radius: 12px; overflow: hidden; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.05); transition: transform 0.2s; }
      .gallery-card:hover { transform: translateY(-3px); }
      .gallery-img-wrap { overflow: hidden; height: 172px; }
      .gallery-card img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.45s ease; }
      .gallery-card:hover img { transform: scale(1.06); }
      .gallery-card figcaption { padding: 11px 14px; display: flex; flex-direction: column; gap: 2px; }
      .gallery-card strong { font-size: 14px; color: #0b1d45; }
      .gallery-card span { font-size: 12px; color: #64748b; }

      .section-highlight { outline: 3px solid #1d4ed8 !important; outline-offset: 2px; }

      @media (max-width: 960px) {
        .hero-grid, .spotlight-stage, .bento-grid, .campus-split { grid-template-columns: 1fr; }
        .photo-tile.tile-wide { grid-column: auto; }
        .hero h1 { font-size: 29px; }
      }

      @media (max-width: 600px) {
        .site-search { width: 100%; order: 3; }
        .gallery-grid, .snapshot-row { grid-template-columns: 1fr; }
        .search-dropdown { left: 0; right: 0; width: 100%; }
      }
    `,
  ],
})
export class DemoSchoolComponent implements OnInit, OnDestroy {
  @ViewChild('searchWrapper') searchWrapper?: ElementRef<HTMLElement>;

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

  readonly facilities: CampusFacilityItem[] = [
    {
      id: 'admissions',
      num: '01',
      tabLabel: 'Admissions',
      category: 'Admissions 2026–27',
      title: 'Admissions Open from Nursery to Class IX & Class XI',
      description:
        'Applications open in January at our Irinjalakuda campus office for the upcoming academic year across Foundation, Preparatory, Middle, Secondary & Senior Secondary wings.',
      meta: 'Koodalmanikyam Road Campus • Applications Open January',
      highlights: [
        'Required: Birth certificate, previous report card, passport photographs',
        'Transfer Certificate required for Class II onwards',
        'Campus admission desk open Mon–Sat, 8:30 AM – 4:00 PM',
      ],
      imageUrl: '/assets/photo-admissions.jpg',
      keywords:
        'admission apply registration january nursery kg class 1 9 11 birth certificate tc transfer certificate report card photo',
    },
    {
      id: 'labs',
      num: '02',
      tabLabel: 'Science & Labs',
      category: 'STEM & Innovation',
      title: 'Physics, Chemistry, Biology & Robotics Laboratories',
      description:
        'Dedicated subject laboratories paired with two Computer & Robotics innovation labs designed for hands-on experimentation and practical CBSE board readiness.',
      meta: 'Dedicated Practical Labs & Two Computer Innovation Labs',
      highlights: [
        'Full Physics, Chemistry & Biology practical benches with safety supervision',
        'Dual Computer Science & Robotics coding workstations',
        'Interactive smart displays across Primary through Class XII classrooms',
      ],
      imageUrl: '/assets/photo-lab.jpg',
      keywords:
        'stem science lab physics chemistry biology computer robotics innovation smart classroom technology',
    },
    {
      id: 'sports',
      num: '03',
      tabLabel: 'Sports & Library',
      category: 'Library & Athletics',
      title: '12,000+ Volume Library, Outdoor Courts & Auditorium',
      description:
        'Spacious central reading hall alongside outdoor basketball courts, full-size football ground, indoor multi-purpose auditorium, and trained medical infirmary.',
      meta: 'Central Reading Room • Football Ground & Basketball Court',
      highlights: [
        '12,000+ fiction, reference & competitive exam titles',
        'Outdoor basketball court and full-size football field',
        'Indoor cultural auditorium and full-time infirmary support',
      ],
      imageUrl: '/assets/real-sports.jpg',
      keywords:
        'library books reading sports football basketball auditorium infirmary medical clinic playground',
    },
    {
      id: 'transport',
      num: '04',
      tabLabel: 'Bus Routes',
      category: 'Campus Transport',
      title: '14 School Buses Serving Thrissur District',
      description:
        'Safe daily campus transport with trained attendants covering Irinjalakuda town, Chalakudy, Kodungallur, Mala, and Thrissur corridors.',
      meta: '14 GPS-Tracked Bus Routes • Trained Attendants',
      highlights: [
        'Dedicated pickup/drop routes across Chalakudy & Kodungallur',
        'Coverage spanning Irinjalakuda, Mala & Thrissur routes',
        'GPS tracking and trained route attendants aboard every bus',
      ],
      imageUrl: '/assets/photo-bus.jpg',
      keywords:
        'bus transport route chalakudy kodungallur mala irinjalakuda thrissur pickup drop fees',
    },
    {
      id: 'curriculum',
      num: '05',
      tabLabel: 'CBSE Curriculum',
      category: 'Academics',
      title: 'CBSE Affiliation 930012 • KG to Class XII Streams',
      description:
        'Structured NCERT-aligned academics combining strong foundational literacy, Languages including Malayalam & English, Science, Mathematics, and Senior Secondary Science & Commerce streams.',
      meta: 'NCERT Aligned • Science & Commerce Senior Secondary',
      highlights: [
        'Kindergarten timings: 9:00 AM – 12:45 PM (Mon–Fri)',
        'Regular classes I–XII: 8:45 AM – 3:15 PM (Mon–Fri)',
        'Senior Secondary Science & Commerce board pathways',
      ],
      imageUrl: '/assets/photo-books.jpg',
      keywords:
        'cbse syllabus ncert affiliation 930012 kindergarten primary secondary senior science commerce fee scholarship',
    },
    {
      id: 'office',
      num: '06',
      tabLabel: 'Classrooms & Desk',
      category: 'Campus Office & Faculty',
      title: 'Classrooms, Faculty Guidance & Parent Helpdesk',
      description:
        'Bright, ventilated classrooms led by experienced teachers, backed by a responsive Koodalmanikyam Road administrative office for fees, TC, and parent enquiries.',
      meta: '+91 480 282 5678 • info@abcpublicschool.edu.in',
      highlights: [
        'Direct office desk hours: Mon–Sat, 8:30 AM – 4:00 PM',
        'Fee structure enquiries, bus passes & transfer certificates',
        'Scheduled parent-teacher academic progress consultations',
      ],
      imageUrl: '/assets/real-classroom.jpg',
      keywords:
        'office desk phone contact email address koodalmanikyam road fee structure hours appointment classroom',
    },
  ];

  readonly campusGallery: CampusGalleryItem[] = [
    {
      id: 'library-hall',
      title: 'Central Reading Hall',
      subtitle: '12,000+ Volumes & Quiet Study Tables',
      imageUrl: '/assets/photo-studyhall.jpg',
    },
    {
      id: 'classrooms',
      title: 'Bright School Classrooms',
      subtitle: 'Engaging Student Spaces, KG – Class XII',
      imageUrl: '/assets/real-classroom.jpg',
    },
    {
      id: 'stem-lab',
      title: 'Chemistry & Science Lab',
      subtitle: 'Hands-on Practical Sessions',
      imageUrl: '/assets/photo-lab.jpg',
    },
    {
      id: 'sports-grounds',
      title: 'Sports Courts & Ground',
      subtitle: 'Basketball, Football & Outdoor Athletics',
      imageUrl: '/assets/real-sports.jpg',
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
      title: 'Student registrations open for Science Exhibition, Robotics Club & Sports Trials.',
    },
  ];

  private readonly searchableEntries: SchoolSearchEntry[] = [
    ...this.facilities.map((item) => ({
      id: item.id,
      targetId: item.id,
      category: item.tabLabel,
      title: item.title,
      summary: item.description,
      keywords: item.keywords,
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
        'Admissions 2026–27 forms, bus pass renewals, Science Exhibition, Robotics Club & Sports Trials.',
      keywords: 'notice circular event announcement exhibition club sports',
    },
    {
      id: 'campus-life',
      targetId: 'campus-life',
      category: 'Gallery',
      title: 'Life at ABC Public School Gallery',
      summary:
        'View photos of our reading hall, classrooms, science laboratory, and sports courts.',
      keywords: 'photo gallery images campus classroom library lab playground',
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
  readonly activeFacilityIndex = signal(0);
  readonly failedVideos = signal<Record<string, boolean>>({});
  readonly searchQuery = signal('');
  readonly searchOpen = signal(false);
  readonly highlightedId = signal<string | null>(null);

  readonly activeFacility = computed(
    () => this.facilities[this.activeFacilityIndex()] ?? this.facilities[0]
  );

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
    this.slideshowTimer = setInterval(() => {
      this.activeSlide.update((idx) => (idx + 1) % this.heroSlides.length);
    }, 7500);
  }

  selectFacility(index: number): void {
    if (index >= 0 && index < this.facilities.length) {
      this.activeFacilityIndex.set(index);
    }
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
    const matchedIdx = this.facilities.findIndex((f) => f.id === targetId);
    if (matchedIdx !== -1) {
      this.activeFacilityIndex.set(matchedIdx);
    }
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
