import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatMessage, ChatSubmitPayload, SchoolWidgetConfig } from '../models/widget.models';
import { ChatMessagesComponent } from './chat-messages.component';
import { ChatInputComponent } from './chat-input.component';

@Component({
  selector: 'gj-chat-sidebar',
  standalone: true,
  imports: [CommonModule, ChatMessagesComponent, ChatInputComponent],
  template: `
    <div
      class="gj-backdrop"
      [class.gj-backdrop-open]="isOpen"
      (click)="close.emit()"
      aria-hidden="true"
    ></div>

    <aside
      class="gj-sidebar"
      [class.gj-sidebar-open]="isOpen"
      role="dialog"
      aria-modal="true"
      [attr.aria-hidden]="!isOpen"
      [attr.aria-label]="config.assistant_name"
    >
      <!-- Compact Curved Header matching reference proportion -->
      <header class="gj-header">
        <div class="gj-header-brand">
          <div class="gj-logo-circle">
            <img src="/assets/gj-chatbot-logo.svg?v=3" alt="Help Desk" class="gj-logo-img" />
          </div>

          <div class="gj-header-text">
            <div class="gj-assistant-title">{{ config.assistant_name }}</div>
            @if (config.assistant_subtitle) {
              <div class="gj-assistant-subtitle">{{ config.assistant_subtitle }}</div>
            }
          </div>
        </div>

        <div class="gj-header-actions">
          <button
            type="button"
            class="gj-icon-btn gj-compose-btn"
            aria-label="New conversation"
            (click)="resetChat.emit()"
          >
            <svg viewBox="0 0 20 20" fill="none" class="gj-action-icon" aria-hidden="true">
              <path
                d="M11 3.5H5.5C4.4 3.5 3.5 4.4 3.5 5.5V14.5C3.5 15.6 4.4 16.5 5.5 16.5H14.5C15.6 16.5 16.5 15.6 16.5 14.5V9"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M15.3 2.9C15.9 2.3 16.9 2.3 17.5 2.9C18.1 3.5 18.1 4.5 17.5 5.1L10.3 12.3L7.5 13L8.2 10.2L15.3 2.9Z"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span class="gj-btn-tooltip" role="tooltip">New conversation</span>
          </button>

          <button
            type="button"
            class="gj-icon-btn"
            aria-label="Close"
            title="Close (Esc)"
            (click)="close.emit()"
          >
            <svg viewBox="0 0 20 20" fill="none" class="gj-action-icon" aria-hidden="true">
              <path
                d="M5 5L15 15M15 5L5 15"
                stroke="currentColor"
                stroke-width="1.85"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      <gj-chat-messages
        [welcomeMessage]="config.welcome_message"
        [messages]="messages"
        [isLoading]="isLoading"
        (retryMessage)="retryMessage.emit($event)"
      />

      <gj-chat-input
        [disabled]="isLoading"
        [suggestedQuestions]="config.suggested_questions"
        (selectQuestion)="sendMessage.emit({ text: $event, files: [] })"
        (sendMessage)="sendMessage.emit($event)"
      />

      <div class="gj-powered-bar">
        <span>Powered by <strong>GJ Infotech</strong></span>
      </div>
    </aside>
  `,
  styles: [
    `
      :host,
      button {
        font-family: inherit;
      }

      .gj-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.2);
        backdrop-filter: blur(2px);
        opacity: 0;
        pointer-events: none;
        z-index: 2147483001;
        transition: opacity 0.26s ease;
      }

      .gj-backdrop.gj-backdrop-open {
        opacity: 1;
        pointer-events: auto;
      }

      .gj-sidebar {
        position: fixed;
        top: 14px;
        right: 14px;
        bottom: 14px;
        width: 396px;
        max-width: calc(100vw - 28px);
        height: calc(100vh - 28px);
        height: calc(100dvh - 28px);
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        box-shadow:
          0 24px 48px -12px rgba(15, 23, 42, 0.22),
          0 0 0 1px rgba(15, 23, 42, 0.04);
        z-index: 2147483002;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        transform: translateX(calc(100% + 28px));
        visibility: hidden;
        transition:
          transform 0.32s cubic-bezier(0.22, 1, 0.36, 1),
          visibility 0.32s ease;
      }

      .gj-sidebar.gj-sidebar-open {
        transform: translateX(0);
        visibility: visible;
      }

      .gj-header {
        position: relative;
        z-index: 5;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 11px 14px;
        background: linear-gradient(
          135deg,
          #163e99 0%,
          var(--gj-primary, #1b4bb8) 55%,
          #2b66df 100%
        );
        color: #ffffff;
        border-top-left-radius: 20px;
        border-top-right-radius: 20px;
        overflow: visible;
      }

      .gj-header-brand {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .gj-logo-circle {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: #ffffff;
        padding: 2px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.16);
      }

      .gj-logo-img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        border-radius: 50%;
      }

      .gj-logo-fallback {
        font-size: 11px;
        font-weight: 700;
        color: var(--gj-primary, #1b4bb8);
      }

      .gj-header-text {
        min-width: 0;
      }

      .gj-assistant-title {
        font-size: 15.5px;
        font-weight: 700;
        letter-spacing: -0.025em;
        line-height: 1.2;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .gj-assistant-subtitle {
        margin-top: 2px;
        font-size: 11.75px;
        font-weight: 400;
        letter-spacing: -0.01em;
        color: rgba(255, 255, 255, 0.85);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .gj-header-actions {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }

      .gj-icon-btn {
        position: relative;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: none;
        background: transparent;
        color: rgba(255, 255, 255, 0.92);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background-color 0.16s ease, color 0.16s ease;
      }

      .gj-icon-btn:hover {
        background: rgba(255, 255, 255, 0.16);
        color: #ffffff;
      }

      .gj-btn-tooltip {
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        background: #0f172a;
        color: #f8fafc;
        font-size: 11.5px;
        font-weight: 500;
        padding: 5px 10px;
        border-radius: 7px;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        transform: translateY(-3px);
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.24);
        transition: opacity 0.16s ease, transform 0.16s ease;
        z-index: 20;
      }

      .gj-compose-btn:hover .gj-btn-tooltip,
      .gj-compose-btn:focus-visible .gj-btn-tooltip {
        opacity: 1;
        transform: translateY(0);
      }

      .gj-action-icon {
        width: 17px;
        height: 17px;
      }

      .gj-powered-bar {
        flex-shrink: 0;
        background: #ffffff;
        padding: 5px 12px 7px;
        text-align: center;
        font-size: 10.5px;
        color: #94a3b8;
      }

      @media (max-width: 640px) {
        .gj-sidebar {
          top: 0;
          right: 0;
          bottom: 0;
          width: 100vw;
          max-width: 100vw;
          height: 100dvh;
          border-radius: 0;
          border: none;
          transform: translateX(100%);
        }

        .gj-header {
          border-top-left-radius: 0;
          border-top-right-radius: 0;
        }
      }
    `,
  ],
})
export class ChatSidebarComponent {
  @Input({ required: true }) config!: SchoolWidgetConfig;
  @Input() isOpen = false;
  @Input() messages: ChatMessage[] = [];
  @Input() isLoading = false;

  @Output() close = new EventEmitter<void>();
  @Output() resetChat = new EventEmitter<void>();
  @Output() sendMessage = new EventEmitter<ChatSubmitPayload>();
  @Output() retryMessage = new EventEmitter<ChatSubmitPayload>();

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen) {
      this.close.emit();
    }
  }
}
