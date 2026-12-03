import { Component } from '@angular/core';
import { GjSchoolWidgetComponent } from '../../widget/gj-school-widget.component';

@Component({
  selector: 'app-demo-school',
  standalone: true,
  imports: [GjSchoolWidgetComponent],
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
            <a href="#admissions">Admissions</a>
            <a href="#facilities">Facilities</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
      </header>

      <!-- Hero Section -->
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
            <div class="hero-actions">
              <a href="#admissions" class="btn-primary">Explore Admissions</a>
              <a href="#facilities" class="btn-secondary">Campus Facilities</a>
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

      <!-- Footer -->
      <footer id="contact" class="site-footer">
        <div class="container footer-inner">
          <div>
            <strong>ABC Public School</strong> — Koodalmanikyam Road, Irinjalakuda, Thrissur,
            Kerala 680121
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
        gap: 24px;
      }

      .nav-links a {
        text-decoration: none;
        color: #334155;
        font-size: 14px;
        font-weight: 500;
      }

      .nav-links a:hover {
        color: #2563eb;
      }

      .hero {
        background: linear-gradient(135deg, #eff6ff 0%, #ffffff 65%, #f8fafc 100%);
        padding: 56px 0;
        border-bottom: 1px solid #e2e8f0;
      }

      .hero-grid {
        display: grid;
        grid-template-columns: 1.25fr 0.95fr;
        gap: 32px;
        align-items: center;
      }

      .hero-pill {
        display: inline-block;
        background: #eff6ff;
        color: #1d4ed8;
        border: 1px solid #bfdbfe;
        font-size: 12px;
        font-weight: 600;
        padding: 5px 12px;
        border-radius: 999px;
        margin-bottom: 14px;
      }

      .hero h1 {
        margin: 0 0 14px;
        font-size: 35px;
        letter-spacing: -0.02em;
        line-height: 1.18;
        color: #0f172a;
      }

      .hero p {
        margin: 0 0 24px;
        font-size: 15.5px;
        line-height: 1.65;
        color: #475569;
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
      }

      .btn-primary {
        background: #2563eb;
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
        border-top: 3.5px solid #2563eb;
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
        padding: 52px 0;
        flex: 1 0 auto;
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

      @media (max-width: 860px) {
        .hero-grid,
        .cards-grid {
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
export class DemoSchoolComponent {}
