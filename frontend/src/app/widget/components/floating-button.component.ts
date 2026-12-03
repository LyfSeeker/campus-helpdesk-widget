import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'gj-floating-button',
  standalone: true,
  template: `
    <div
      class="gj-launcher-wrap"
      [class.gj-launcher-left]="position === 'bottom-left'"
      [class.gj-launcher-hidden]="isOpen"
    >
      <button
        type="button"
        class="gj-fab"
        [attr.aria-label]="'Chat with ' + assistantName"
        [attr.aria-expanded]="isOpen"
        (click)="toggle.emit()"
      >
        <span class="gj-fab-ring" aria-hidden="true"></span>
        <span class="gj-fab-tooltip" role="tooltip">Chat with us</span>

        <!-- Clean friendly speech bubble icon (non-AI, non-headset) -->
        <svg
          class="gj-fab-icon"
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M14 4.4C8.65 4.4 4.3 8.42 4.3 13.36C4.3 15.72 5.29 17.87 6.91 19.47L6.12 23.15L9.92 21.54C11.18 22.03 12.56 22.32 14 22.32C19.35 22.32 23.7 18.3 23.7 13.36C23.7 8.42 19.35 4.4 14 4.4Z"
            fill="rgba(255,255,255,0.16)"
            stroke="#FFFFFF"
            stroke-width="1.9"
            stroke-linejoin="round"
          />
          <circle class="gj-dot gj-dot-1" cx="10.2" cy="13.4" r="1.35" fill="#FFFFFF" />
          <circle class="gj-dot gj-dot-2" cx="14" cy="13.4" r="1.35" fill="#FFFFFF" />
          <circle class="gj-dot gj-dot-3" cx="17.8" cy="13.4" r="1.35" fill="#FFFFFF" />
        </svg>
      </button>
    </div>
  `,
  styles: [
    `
      :host,
      button {
        font-family: inherit;
      }

      .gj-launcher-wrap {
        position: fixed;
        right: 24px;
        bottom: 24px;
        z-index: 2147483000;
        transition: opacity 0.22s ease, transform 0.22s ease;
      }

      .gj-launcher-wrap.gj-launcher-left {
        right: auto;
        left: 24px;
      }

      .gj-launcher-wrap.gj-launcher-hidden {
        opacity: 0;
        pointer-events: none;
        transform: scale(0.84) translateY(8px);
      }

      .gj-fab {
        position: relative;
        width: 58px;
        height: 58px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: linear-gradient(
          135deg,
          #163e99 0%,
          var(--gj-primary, #1b4bb8) 55%,
          #2b66df 100%
        );
        color: #ffffff;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-shadow:
          inset 0 1px 1px rgba(255, 255, 255, 0.28),
          0 12px 28px -6px rgba(22, 62, 153, 0.44),
          0 4px 12px -2px rgba(15, 23, 42, 0.2);
        transition:
          transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1),
          box-shadow 0.25s ease,
          filter 0.2s ease;
        outline: none;
      }

      .gj-fab-ring {
        position: absolute;
        inset: -3px;
        border-radius: 50%;
        border: 2px solid rgba(43, 102, 223, 0.45);
        opacity: 0;
        transform: scale(0.95);
        pointer-events: none;
      }

      .gj-fab:hover .gj-fab-ring {
        animation: gjHoverPulse 1.5s cubic-bezier(0.22, 1, 0.36, 1) infinite;
      }

      .gj-fab:hover {
        transform: scale(1.08) translateY(-3px);
        filter: brightness(1.06);
        box-shadow:
          inset 0 1px 1px rgba(255, 255, 255, 0.35),
          0 18px 34px -6px rgba(27, 75, 184, 0.5),
          0 8px 18px -4px rgba(15, 23, 42, 0.22);
      }

      .gj-fab:active {
        transform: scale(0.96);
      }

      .gj-fab:focus-visible {
        box-shadow:
          0 0 0 3px #ffffff,
          0 0 0 5px var(--gj-primary, #1b4bb8);
      }

      .gj-fab-icon {
        width: 28px;
        height: 28px;
        display: block;
        transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      .gj-fab:hover .gj-fab-icon {
        transform: scale(1.06) rotate(-5deg);
      }

      .gj-dot {
        transform-box: fill-box;
        transform-origin: center;
      }

      .gj-fab:hover .gj-dot-1 {
        animation: gjDotWave 0.9s ease-in-out infinite;
      }

      .gj-fab:hover .gj-dot-2 {
        animation: gjDotWave 0.9s ease-in-out 0.14s infinite;
      }

      .gj-fab:hover .gj-dot-3 {
        animation: gjDotWave 0.9s ease-in-out 0.28s infinite;
      }

      @keyframes gjDotWave {
        0%,
        100% {
          transform: translateY(0);
        }
        50% {
          transform: translateY(-2.2px);
        }
      }

      @keyframes gjHoverPulse {
        0% {
          opacity: 0.65;
          transform: scale(0.98);
        }
        100% {
          opacity: 0;
          transform: scale(1.34);
        }
      }

      .gj-fab-tooltip {
        position: absolute;
        right: 74px;
        top: 50%;
        transform: translateY(-50%) translateX(8px);
        background: #0f172a;
        color: #f8fafc;
        font-size: 12.5px;
        font-weight: 500;
        padding: 7px 12px;
        border-radius: 999px;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        box-shadow: 0 10px 24px rgba(15, 23, 42, 0.22);
        transition:
          opacity 0.2s ease,
          transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .gj-launcher-left .gj-fab-tooltip {
        right: auto;
        left: 74px;
        transform: translateY(-50%) translateX(-8px);
      }

      .gj-fab:hover .gj-fab-tooltip,
      .gj-fab:focus-visible .gj-fab-tooltip {
        opacity: 1;
        transform: translateY(-50%) translateX(0);
      }

      @media (max-width: 640px) {
        .gj-launcher-wrap {
          right: 16px;
          bottom: 16px;
        }

        .gj-launcher-wrap.gj-launcher-left {
          left: 16px;
        }

        .gj-fab {
          width: 56px;
          height: 56px;
        }

        .gj-fab-tooltip {
          display: none;
        }
      }
    `,
  ],
})
export class FloatingButtonComponent {
  @Input() isOpen = false;
  @Input() assistantName = 'School Help Desk';
  @Input() position: 'bottom-right' | 'bottom-left' = 'bottom-right';
  @Output() toggle = new EventEmitter<void>();
}
