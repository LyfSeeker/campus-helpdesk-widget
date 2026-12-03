import {
  AfterViewChecked,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatMessage, ChatSubmitPayload } from '../models/widget.models';

interface TextSegment {
  type: 'text' | 'link';
  value: string;
}

@Component({
  selector: 'gj-chat-messages',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="gj-messages-scroll" #scrollContainer>
      <!-- Conversation Thread (starts with school's incoming greeting bubble) -->
      <div class="gj-message-list" role="log" aria-live="polite">
        <div class="gj-msg-row gj-msg-ai">
          <div class="gj-bot-avatar" aria-hidden="true">
            <img src="/assets/gj-chatbot-logo.svg?v=3" alt="" />
          </div>
          <div class="gj-bubble gj-bubble-ai">
            <p class="gj-msg-para">{{ welcomeMessage }}</p>
          </div>
        </div>

        @for (msg of messages; track msg.id) {
          <div
            class="gj-msg-row"
            [class.gj-msg-user]="msg.role === 'user'"
            [class.gj-msg-ai]="msg.role === 'assistant'"
          >
            @if (msg.role === 'assistant') {
              <div class="gj-bot-avatar" aria-hidden="true">
                <img src="/assets/gj-chatbot-logo.svg?v=3" alt="" />
              </div>
            }
            <div
              class="gj-bubble"
              [class.gj-bubble-user]="msg.role === 'user'"
              [class.gj-bubble-ai]="msg.role === 'assistant' && !msg.isError"
              [class.gj-bubble-error]="msg.isError"
            >

              @if (msg.attachments && msg.attachments.length > 0) {
                <div class="gj-user-files">
                  @for (fname of msg.attachments; track fname) {
                    <span class="gj-user-file-pill">
                      <svg viewBox="0 0 14 14" fill="none" class="gj-ufile-ico" aria-hidden="true">
                        <path d="M3.5 1.8H8.5L11 4.3V12.2H3.5V1.8Z" stroke="currentColor" stroke-width="1.2"/>
                      </svg>
                      {{ fname }}
                    </span>
                  }
                </div>
              }

              @for (line of splitLines(msg.content); track $index; let lastLine = $last) {
                @if (line.trim() === '') {
                  <div class="gj-line-gap"></div>
                } @else if (isBulletLine(line)) {
                  <div class="gj-bullet-line">
                    <span class="gj-bullet-dot">•</span>
                    <span>
                      @for (seg of parseSegments(stripBullet(line)); track $index) {
                        @if (seg.type === 'link') {
                          <a
                            class="gj-msg-link"
                            [href]="seg.value"
                            target="_blank"
                            rel="noopener noreferrer"
                          >{{ seg.value }}</a>
                        } @else {
                          {{ seg.value }}
                        }
                      }
                      @if (msg.isStreaming && lastLine) {
                        <span class="gj-stream-cursor" aria-hidden="true"></span>
                      }
                    </span>
                  </div>
                } @else {
                  <p class="gj-msg-para">
                    @for (seg of parseSegments(line); track $index) {
                      @if (seg.type === 'link') {
                        <a
                          class="gj-msg-link"
                          [href]="seg.value"
                          target="_blank"
                          rel="noopener noreferrer"
                        >{{ seg.value }}</a>
                      } @else {
                        {{ seg.value }}
                      }
                    }
                    @if (msg.isStreaming && lastLine) {
                      <span class="gj-stream-cursor" aria-hidden="true"></span>
                    }
                  </p>
                }
              }

              @if (msg.sources && msg.sources.length > 0) {
                <div class="gj-sources">
                  @for (src of msg.sources; track src) {
                    <span class="gj-source-pill">
                      <svg viewBox="0 0 14 14" fill="none" class="gj-src-icon" aria-hidden="true">
                        <path d="M3.5 1.8H8.5L11 4.3V12.2H3.5V1.8Z" stroke="currentColor" stroke-width="1.2"/>
                      </svg>
                      {{ src }}
                    </span>
                  }
                </div>
              }

              @if (msg.isError && msg.retryPayload) {
                <button
                  type="button"
                  class="gj-retry-btn"
                  (click)="retryMessage.emit(msg.retryPayload!)"
                >
                  Retry request
                </button>
              }
            </div>
          </div>
        }

        @if (isLoading) {
          <div class="gj-msg-row gj-msg-ai">
            <div class="gj-bot-avatar" aria-hidden="true">
              <img src="/assets/gj-chatbot-logo.svg?v=3" alt="" />
            </div>
            <div class="gj-bubble gj-bubble-ai gj-typing-card" aria-label="Typing">
              <span class="gj-tdot"></span>
              <span class="gj-tdot"></span>
              <span class="gj-tdot"></span>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex: 1 1 auto;
        min-height: 0;
        overflow: hidden;
        font-family: inherit;
      }

      button {
        font-family: inherit;
      }

      .gj-messages-scroll {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 16px 16px 18px;
        background: #f8fafc;
        scroll-behavior: smooth;
      }

      .gj-messages-scroll::-webkit-scrollbar {
        width: 5px;
      }

      .gj-messages-scroll::-webkit-scrollbar-thumb {
        background: #cbd5e1;
        border-radius: 999px;
      }

      .gj-message-list {
        display: flex;
        flex-direction: column;
        gap: 13px;
      }

      .gj-msg-row {
        display: flex;
        align-items: flex-end;
        gap: 8px;
        width: 100%;
        animation: gjMsgIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      .gj-bot-avatar {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        padding: 2px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
      }

      .gj-bot-avatar img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        border-radius: 50%;
      }

      .gj-bot-avatar span {
        font-size: 9px;
        font-weight: 700;
        color: var(--gj-primary, #1b4bb8);
      }

      @keyframes gjMsgIn {
        from {
          opacity: 0;
          transform: translateY(6px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .gj-msg-user {
        justify-content: flex-end;
      }

      .gj-msg-ai {
        justify-content: flex-start;
      }

      .gj-bubble {
        max-width: 82%;
        padding: 11px 14px;
        border-radius: 16px;
        font-size: 13.75px;
        line-height: 1.58;
        word-break: break-word;
      }

      .gj-bubble-user {
        background: linear-gradient(
          135deg,
          #163e99 0%,
          var(--gj-primary, #1b4bb8) 55%,
          #2b66df 100%
        );
        color: #ffffff;
        border-bottom-right-radius: 4px;
        box-shadow: 0 4px 12px rgba(27, 75, 184, 0.22);
      }

      .gj-bubble-ai {
        background: #ffffff;
        color: #0f172a;
        border: 1px solid #e2e8f0;
        border-bottom-left-radius: 4px;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
      }

      .gj-bubble-error {
        background: #fef2f2;
        color: #991b1b;
        border: 1px solid #fecaca;
        border-bottom-left-radius: 4px;
      }

      .gj-ai-tag {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        font-weight: 600;
        color: var(--gj-primary, #2563eb);
        margin-bottom: 6px;
      }

      .gj-desk-ico {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
      }

      .gj-msg-para {
        margin: 0;
      }

      .gj-msg-para + .gj-msg-para {
        margin-top: 5px;
      }

      .gj-line-gap {
        height: 6px;
      }

      .gj-bullet-line {
        display: flex;
        align-items: flex-start;
        gap: 7px;
        margin-top: 4px;
      }

      .gj-bullet-dot {
        color: var(--gj-primary, #2563eb);
        font-weight: 700;
        line-height: 1.45;
      }

      .gj-msg-link {
        color: inherit;
        text-decoration: underline;
        font-weight: 500;
      }

      .gj-bubble-ai .gj-msg-link {
        color: var(--gj-primary, #2563eb);
      }

      .gj-sources {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px solid #f1f5f9;
      }

      .gj-user-files {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 6px;
      }

      .gj-user-file-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 11.5px;
        font-weight: 500;
        color: #ffffff;
        background: rgba(255, 255, 255, 0.18);
        border: 1px solid rgba(255, 255, 255, 0.28);
        padding: 3px 8px;
        border-radius: 7px;
      }

      .gj-ufile-ico {
        width: 11px;
        height: 11px;
      }

      .gj-source-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 11px;
        font-weight: 500;
        color: #475569;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        padding: 2px 8px;
        border-radius: 6px;
      }

      .gj-src-icon {
        width: 11px;
        height: 11px;
        color: var(--gj-primary, #2563eb);
      }

      .gj-retry-btn {
        margin-top: 8px;
        background: #ffffff;
        border: 1px solid #fca5a5;
        color: #b91c1c;
        font-size: 12px;
        font-weight: 600;
        padding: 5px 10px;
        border-radius: 8px;
        cursor: pointer;
      }

      .gj-typing-card {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 13px 16px;
      }

      .gj-tdot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #94a3b8;
        animation: gjTypingDot 1.25s infinite ease-in-out;
      }

      .gj-tdot:nth-child(2) {
        animation-delay: 0.16s;
      }

      .gj-tdot:nth-child(3) {
        animation-delay: 0.32s;
      }

      @keyframes gjTypingDot {
        0%,
        75%,
        100% {
          transform: translateY(0) scale(0.9);
          opacity: 0.4;
        }
        38% {
          transform: translateY(-4px) scale(1.08);
          opacity: 1;
        }
      }

      .gj-stream-cursor {
        display: inline-block;
        width: 2px;
        height: 14px;
        margin-left: 2px;
        vertical-align: -2px;
        border-radius: 1px;
        background: var(--gj-primary, #1b4bb8);
        animation: gjStreamBlink 0.75s step-end infinite;
      }

      @keyframes gjStreamBlink {
        0%,
        100% {
          opacity: 1;
        }
        50% {
          opacity: 0;
        }
      }
    `,
  ],
})
export class ChatMessagesComponent implements AfterViewChecked {
  @Input() welcomeMessage = '';
  @Input() messages: ChatMessage[] = [];
  @Input() isLoading = false;

  @Output() retryMessage = new EventEmitter<ChatSubmitPayload>();

  @ViewChild('scrollContainer') private scrollContainer?: ElementRef<HTMLDivElement>;
  private lastMessageCount = 0;
  private lastTailLength = 0;
  private lastLoadingState = false;

  ngAfterViewChecked(): void {
    const tail = this.messages[this.messages.length - 1];
    const tailLen = tail ? tail.content.length : 0;
    if (
      this.messages.length !== this.lastMessageCount ||
      tailLen !== this.lastTailLength ||
      this.isLoading !== this.lastLoadingState
    ) {
      this.lastMessageCount = this.messages.length;
      this.lastTailLength = tailLen;
      this.lastLoadingState = this.isLoading;
      this.scrollToBottom();
    }
  }

  private scrollToBottom(): void {
    const el = this.scrollContainer?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }

  splitLines(content: string): string[] {
    return content.split(/\r?\n/);
  }

  isBulletLine(line: string): boolean {
    const trimmed = line.trimStart();
    return trimmed.startsWith('• ') || trimmed.startsWith('- ') || trimmed.startsWith('* ');
  }

  stripBullet(line: string): string {
    return line.trimStart().replace(/^[•\-*]\s+/, '');
  }

  parseSegments(text: string): TextSegment[] {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const segments: TextSegment[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = urlRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        segments.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }
      segments.push({ type: 'link', value: match[0] });
      lastIndex = urlRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      segments.push({ type: 'text', value: text.slice(lastIndex) });
    }

    return segments.length > 0 ? segments : [{ type: 'text', value: text }];
  }
}
