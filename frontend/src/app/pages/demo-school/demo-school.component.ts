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
  caption: string;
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
            <span class="strip-accent">Admissions Open 2026-27</span>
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
              From Kindergarten through Class XII, ABC Public School pairs strong CBSE academics
              with active science laboratories, outdoor sports, and caring faculty mentorship.
            </p>

            <div class="hero-actions">
              <a href="#admissions" class="btn-primary">Explore Admissions</a>
              <a href="#campus-life" class="btn-secondary">Life at Campus</a>
            </div>

            <div class="hero-stats">
              <div class="stat-item">
                <strong>KG to XII</strong>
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
                <dd>8:45 AM to 3:15 PM (Mon to Fri)</dd>
              </div>
              <div class="snapshot-row">
                <dt>Kindergarten</dt>
                <dd>9:00 AM to 12:45 PM (Mon to Fri)</dd>
              </div>
              <div class="snapshot-row">
                <dt>Bus Routes</dt>
                <dd>14 buses across Irinjalakuda, Chalakudy, Kodungallur &amp; Thrissur</dd>
              </div>
              <div class="snapshot-row">
                <dt>Office Hours</dt>
                <dd>8:30 AM to 4:00 PM (Mon to Sat)</dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      <!-- School Ticker Ribbon -->
      <div class="campus-ticker" aria-hidden="true">
        <div class="ticker-track">
          <span>CBSE Affiliation 930012</span><span class="ticker-sep">★</span>
          <span>Admissions Open 2026-27 (Nursery to Class IX &amp; XI)</span><span class="ticker-sep">★</span>
          <span>14 School Bus Routes Across Thrissur District</span><span class="ticker-sep">★</span>
          <span>12,000+ Volume Library &amp; Reading Hall</span><span class="ticker-sep">★</span>
          <span>Physics, Chemistry, Biology &amp; Robotics Labs</span><span class="ticker-sep">★</span>
          <span>CBSE Affiliation 930012</span><span class="ticker-sep">★</span>
          <span>Admissions Open 2026-27 (Nursery to Class IX &amp; XI)</span><span class="ticker-sep">★</span>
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
              <span class="number-rule"></span>
              <div class="number-label">{{ stat.label }}</div>
            </div>
          }
        </div>
      </section>

      <!-- Section 2: Interactive School Values & Philosophy -->
      <section #revealEl data-reveal="heart" id="heart" class="heart-section">
        <div class="container heart-grid">
          <div class="reveal-item" [class.is-visible]="visibleSections()['heart']">
            <h2 class="heart-heading">
              <span>A Close-Knit Campus</span>
              <strong>Built on Real Care</strong>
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
            <div class="heart-photo-caption">
              {{ heartPillars[activePillar()].caption }}
            </div>
          </div>
        </div>
      </section>

      <!-- Section 3: Academics & Learning Stages (4-Color Spectrum Divider) -->
      <section #revealEl data-reveal="academics" id="facilities" class="academics-section">
        <div class="container">
          <div
            class="academics-head reveal-item"
            [class.is-visible]="visibleSections()['academics']"
          >
            <div class="academics-kicker">ACADEMICS &amp; FACILITIES</div>
            <h2 class="academics-title">Four Stages of Growing Up at ABC Public School</h2>
          </div>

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
                      {{ lnk.label }} <span class="arrow-ico">↗</span>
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
                  Campus desk is open Mon to Sat, 8:30 AM to 4:00 PM at +91 480 282 5678.
                </p>
              </aside>
            </div>
          </div>
        </div>
      </section>

      <!-- Rich Multi-Column School Footer -->
      <footer
        id="contact"
        class="site-footer"
        [class.footer-highlight]="highlightedId() === 'contact'"
      >
        <div class="container footer-grid">
          <div class="footer-col">
            <div class="footer-brand-row">
              <img src="/assets/abc-school-logo.svg" alt="ABC Public School" class="footer-crest" />
              <div>
                <div class="footer-brand-title">ABC Public School</div>
                <div class="footer-brand-sub">CBSE Affiliation No. 930012 • Est. 2004</div>
              </div>
            </div>
            <p class="footer-about">
              An English-medium CBSE senior secondary institution on Koodalmanikyam Road,
              Irinjalakuda. Dedicated to balanced academics, science discovery, athletics, and
              attentive student mentorship from Nursery to Class XII.
            </p>
            <div class="footer-code">
              Classes: Nursery to Class XII (Science &amp; Commerce Streams)
            </div>
          </div>

          <div class="footer-col">
            <h4>Quick Navigation</h4>
            <ul class="footer-list">
              <li><a href="#about">School Overview</a></li>
              <li><a href="#heart">Our Approach</a></li>
              <li><a href="#admissions">Admissions 2026-27</a></li>
              <li><a href="#labs">Science &amp; Computer Labs</a></li>
              <li><a href="#campus-life">Campus Life &amp; Gallery</a></li>
              <li><a href="#notices">School Notice Board</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h4>Timings &amp; Transport</h4>
            <ul class="footer-list">
              <li><strong>Classes I to XII:</strong> 8:45 AM to 3:15 PM (Mon to Fri)</li>
              <li><strong>Kindergarten:</strong> 9:00 AM to 12:45 PM (Mon to Fri)</li>
              <li><strong>Campus Office:</strong> 8:30 AM to 4:00 PM (Mon to Sat)</li>
              <li><strong>School Buses:</strong> 14 routes across Irinjalakuda, Chalakudy, Kodungallur, Mala &amp; Thrissur</li>
            </ul>
          </div>

          <div class="footer-col">
            <h4>Visit &amp; Contact Desk</h4>
            <ul class="footer-list">
              <li><strong>Address:</strong> Koodalmanikyam Road, Irinjalakuda, Thrissur, Kerala 680121</li>
              <li><strong>Phone:</strong> +91 480 282 5678</li>
              <li><strong>Email:</strong> info&#64;abcpublicschool.edu.in</li>
              <li><strong>Required Docs:</strong> Birth certificate, TC (Class II+), report card &amp; 4 photos</li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <div class="container footer-bottom-inner">
            <span>© 2026 ABC Public School, Irinjalakuda, Thrissur, Kerala. All rights reserved.</span>
            <span>School Assistant Chatbot Demo Host</span>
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
      .search-bar { display: flex; align-items: center; gap: 8px; background: #e6edf8; border: 1px solid #cbd7ea; border-radius: 999px; padding: 6px 12px; }
      .search-bar:focus-within { background: #f6f9fe; border-color: #1d4ed8; box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14); }
      .search-icon { width: 15px; height: 15px; color: #64748b; flex-shrink: 0; }
      .search-input { border: 0; background: transparent; outline: none; width: 100%; font-size: 13.25px; color: #0f172a; font-family: inherit; }
      .search-input::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }
      .search-clear { border: 0; background: #d5e0f0; color: #334155; width: 18px; height: 18px; border-radius: 50%; font-size: 13px; cursor: pointer; display: grid; place-items: center; padding: 0; }
      .search-dropdown { position: absolute; top: calc(100% + 8px); right: 0; width: min(360px, 90vw); background: #f6f9fe; border: 1px solid #d4dfef; border-radius: 12px; box-shadow: 0 18px 38px rgba(11, 29, 69, 0.18); overflow: hidden; z-index: 40; }
      .dropdown-meta { padding: 8px 14px; font-size: 11px; font-weight: 700; color: #475569; background: #e8eff9; border-bottom: 1px solid #d4dfef; text-transform: uppercase; }
      .search-item { width: 100%; text-align: left; border: 0; border-bottom: 1px solid #e5ecf6; background: #f6f9fe; padding: 11px 14px; cursor: pointer; display: block; font-family: inherit; }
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

      .hero-card { animation: fadeUpIn 0.85s ease 0.12s both; background: rgba(244, 248, 253, 0.96); color: #0f172a; border-top: 4px solid #f59e0b; border-radius: 14px; padding: 24px; box-shadow: 0 20px 44px rgba(8, 18, 42, 0.34); }
      .hero-card-head { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; padding-bottom: 14px; border-bottom: 1px solid #d6e1f0; }
      .mini-crest { width: 40px; height: 40px; }
      .hero-card-head h3 { margin: 0; font-size: 16.5px; color: #0b1d45; }
      .hero-card-head span { font-size: 12.25px; color: #64748b; }
      .snapshot-list { margin: 0; display: flex; flex-direction: column; gap: 11px; }
      .snapshot-row { display: grid; grid-template-columns: 116px 1fr; gap: 10px; font-size: 13.5px; line-height: 1.45; }
      .snapshot-row dt { font-weight: 600; color: #0b1d45; }
      .snapshot-row dd { margin: 0; color: #475569; }

      /* Count-Up Numbers Strip */
      .numbers-band { background: linear-gradient(180deg, #edf2fa 0%, #e7eef8 100%); border-bottom: 1px solid #d4dfef; padding: 44px 0; }
      .numbers-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; text-align: center; }
      .number-col { padding: 8px 12px; border-right: 1px solid #cedaec; display: flex; flex-direction: column; align-items: center; }
      .number-col:last-child { border-right: 0; }
      .number-value { font-size: 38px; font-weight: 800; letter-spacing: -0.03em; color: #0b1d45; font-variant-numeric: tabular-nums; line-height: 1.1; }
      .number-rule { width: 32px; height: 3px; background: #eab308; margin: 9px 0 7px; border-radius: 2px; }
      .number-label { font-size: 13px; font-weight: 500; color: #475569; }

      /* Interactive Heart Section */
      .heart-section { background: #f4f7fc; padding: 74px 0; }
      .heart-grid { display: grid; grid-template-columns: 0.94fr 1.06fr; gap: 50px; align-items: center; }
      .heart-heading { margin: 0 0 28px; font-size: 37px; line-height: 1.15; letter-spacing: -0.02em; }
      .heart-heading span { display: block; font-weight: 400; color: #334155; }
      .heart-heading strong { display: block; font-weight: 800; color: #0b1d45; }
      .pillar-list { display: flex; flex-direction: column; gap: 12px; }
      .pillar-btn { width: 100%; border: 1px solid transparent; background: transparent; padding: 10px 14px 10px 0; border-radius: 6px; text-align: left; display: flex; align-items: stretch; gap: 16px; cursor: pointer; font-family: inherit; transition: background-color 0.2s, box-shadow 0.2s, border-color 0.2s; }
      .pillar-btn.pillar-active { background: #fafcff; border-color: #d6e1f0; box-shadow: 0 8px 22px rgba(11, 29, 69, 0.06); }
      .pillar-bar { width: 5px; border-radius: 3px; flex-shrink: 0; opacity: 0.72; transition: opacity 0.2s, transform 0.2s; }
      .pillar-btn.pillar-active .pillar-bar, .pillar-btn:hover .pillar-bar { opacity: 1; transform: scaleY(1.04); }
      .pillar-num { font-size: 21px; font-weight: 300; color: #475569; line-height: 1; margin-bottom: 4px; }
      .pillar-title { font-size: 16.5px; font-weight: 700; color: #1e293b; }
      .pillar-desc { margin: 7px 0 0; font-size: 13.75px; line-height: 1.6; color: #475569; animation: fadeUpIn 0.3s ease; }

      .heart-photo-frame { position: relative; height: 435px; overflow: hidden; border-radius: 8px; background: #dbe4f2; box-shadow: 0 20px 44px rgba(11, 29, 69, 0.14); }
      .heart-photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transform: scale(1.03); transition: opacity 0.55s ease, transform 0.85s ease; }
      .heart-photo.photo-active { opacity: 1; transform: scale(1); }
      .heart-photo-caption { position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; padding: 18px 22px; background: linear-gradient(transparent, rgba(11, 29, 69, 0.86)); color: #fff; font-size: 13.5px; font-weight: 600; }

      /* 4-Color Spectrum Academics Section */
      .academics-section { background: linear-gradient(180deg, #edf2fa 0%, #f5f8fd 100%); padding: 74px 0; }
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
      .arrow-ico { transition: transform 0.2s; display: inline-block; }
      .wing-links a:hover .arrow-ico { transform: translate(2px, -2px); }
      .wing-photo-wrap { height: 172px; overflow: hidden; border-radius: 6px; background: #f1f5f9; }
      .wing-photo-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.5s ease; }
      .wing-col:hover .wing-photo-wrap img { transform: scale(1.06); }

      .section-highlight { outline: 3px solid #1d4ed8 !important; outline-offset: 3px; }

      @media (max-width: 960px) {
        .hero-grid, .heart-grid, .wings-grid { grid-template-columns: 1fr; }
        .numbers-grid { grid-template-columns: repeat(2, 1fr); }
        .number-col { border-right: 0; border-bottom: 1px solid #e5e7eb; padding-bottom: 14px; }
        .heart-photo-frame { height: 320px; }
        .hero h1 { font-size: 29px; }
      }

      @media (max-width: 600px) {
        .site-search { width: 100%; order: 3; }
        .snapshot-row, .numbers-grid { grid-template-columns: 1fr; }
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
    { id: 'years', target: 22, suffix: '+', label: 'Years Serving Thrissur Since 2004' },
    { id: 'students', target: 1450, suffix: '+', label: 'Students on Campus (KG to XII)' },
    { id: 'books', target: 12000, suffix: '+', label: 'Volumes in Central Library' },
    { id: 'buses', target: 14, suffix: '', label: 'GPS Campus Bus Routes' },
  ];

  readonly heartPillars: HeartPillar[] = [
    {
      id: 'child',
      num: '01',
      color: '#eab308',
      title: 'Personal Attention from Day One',
      caption: 'Early Years Wing • Play-Based Classroom Sessions',
      description:
        'Small class sections from Nursery through Class XII allow our teachers to know every student well, encouraging curiosity, confidence, and steady academic growth.',
      imageUrl: '/assets/photo-early-years.jpg',
    },
    {
      id: 'community',
      num: '02',
      color: '#dc2626',
      title: 'Teachers Who Mentor Beyond Books',
      caption: 'Irinjalakuda Campus • Students & Faculty Mentorship',
      description:
        'Experienced CBSE educators guide students across Irinjalakuda, Chalakudy, Kodungallur, and Thrissur in classroom studies, public speaking, music, and athletics.',
      imageUrl: '/assets/photo-india-students.jpg',
    },
    {
      id: 'discovery',
      num: '03',
      color: '#1e3a8a',
      title: 'Learning by Experimenting',
      caption: 'Science Block • Physics, Chemistry & Biology Labs',
      description:
        'Practical laboratory sessions in Physics, Chemistry, Biology, Computer Science, and Robotics give students hands-on understanding beyond textbooks.',
      imageUrl: '/assets/photo-lab.jpg',
    },
    {
      id: 'safe-travel',
      num: '04',
      color: '#059669',
      title: 'Safe Door-to-Door Transport & Care',
      caption: 'District Bus Network • 14 GPS-Tracked School Routes',
      description:
        'Fourteen monitored school buses with trained route attendants and an on-campus infirmary look after students reliably throughout the day.',
      imageUrl: '/assets/photo-bus.jpg',
    },
  ];

  readonly academicWings: AcademicWing[] = [
    {
      id: 'admissions',
      title: 'Kindergarten & Primary Years',
      description:
        'Warm early-years classrooms focused on reading, numeracy, art, and discovery. Applications open each January at our Irinjalakuda campus office.',
      links: [
        { label: 'Admissions 2026-27', targetId: 'office' },
        { label: 'Kindergarten Hours', targetId: 'timings' },
      ],
      imageUrl: '/assets/photo-early-years.jpg',
      keywords:
        'admission apply registration january nursery kg class 1 primary birth certificate tc report card',
    },
    {
      id: 'curriculum',
      title: 'Middle & Senior Secondary',
      description:
        'CBSE Affiliation No. 930012 covering NCERT Middle School, Secondary board preparation, and Class XI to XII Science and Commerce streams.',
      links: [
        { label: 'CBSE Affiliation 930012', targetId: 'office' },
        { label: 'Daily School Schedule', targetId: 'timings' },
      ],
      imageUrl: '/assets/photo-books.jpg',
      keywords:
        'cbse syllabus ncert affiliation 930012 middle secondary senior science commerce fee',
    },
    {
      id: 'labs',
      title: 'Science, Computer & Robotics',
      description:
        'Interactive smart classrooms paired with dedicated Physics, Chemistry, Biology labs and two Computer and Robotics innovation rooms.',
      links: [
        { label: 'View Lab Gallery', targetId: 'campus-life' },
        { label: 'Science Exhibitions', targetId: 'notices' },
      ],
      imageUrl: '/assets/photo-lab.jpg',
      keywords:
        'stem science lab physics chemistry biology computer robotics smart classroom',
    },
    {
      id: 'sports',
      title: 'Library, Sports & Auditorium',
      description:
        'Central reading hall with over 12,000 books, outdoor basketball court, football field, indoor auditorium, trained infirmary, and 14 bus routes.',
      links: [
        { label: 'Campus Facilities', targetId: 'campus-life' },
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
      subtitle: '12,000+ Volumes & Quiet Study Tables',
      imageUrl: '/assets/photo-studyhall.jpg',
    },
    {
      id: 'classrooms',
      title: 'Bright School Classrooms',
      subtitle: 'Learning Spaces for KG to Class XII',
      imageUrl: '/assets/real-classroom.jpg',
    },
    {
      id: 'student-life',
      title: 'Students & Mentors',
      subtitle: 'Thrissur Campus Community Since 2004',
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
      title: 'Application forms open for Nursery to Class IX and Class XI (2026-27).',
    },
    {
      date: 'Mon to Sat',
      department: 'Office Desk',
      title: 'Campus admission desk open 8:30 AM to 4:00 PM at Irinjalakuda main block.',
    },
    {
      date: 'Transport',
      department: 'Bus Routes',
      title: 'Bus pass renewals open for Irinjalakuda, Chalakudy, Kodungallur & Thrissur.',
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
      summary: 'Open Mon to Sat, 8:30 AM to 4:00 PM on Koodalmanikyam Road (+91 480 282 5678).',
      keywords: 'office fee tc transfer certificate contact hours appointment',
    },
    {
      id: 'timings',
      targetId: 'timings',
      category: 'Timings',
      title: 'School & Kindergarten Timings',
      summary:
        'Regular classes 8:45 AM to 3:15 PM (Mon to Fri); Kindergarten 9:00 AM to 12:45 PM.',
      keywords: 'timing schedule hours bell morning kindergarten',
    },
    {
      id: 'notices',
      targetId: 'notices',
      category: 'Notices',
      title: 'School Notice Board & Circulars',
      summary: 'Admissions 2026-27 forms, bus passes, Science Exhibition & Sports Trials.',
      keywords: 'notice circular event exhibition club sports',
    },
    {
      id: 'contact',
      targetId: 'contact',
      category: 'Contact',
      title: 'Campus Address, Hours & Footer Directory',
      summary:
        'Koodalmanikyam Road, Irinjalakuda, Thrissur, Kerala 680121 | info@abcpublicschool.edu.in',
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
