import {
  Component,
  Input,
  OnDestroy,
  OnInit,
  ViewEncapsulation,
  inject,
  signal,
} from '@angular/core';
import { ChatMessage, ChatSubmitPayload, SchoolWidgetConfig } from './models/widget.models';
import { ChatWidgetService } from './services/chat-widget.service';
import { FloatingButtonComponent } from './components/floating-button.component';
import { ChatSidebarComponent } from './components/chat-sidebar.component';

@Component({
  selector: 'gj-school-widget',
  standalone: true,
  imports: [FloatingButtonComponent, ChatSidebarComponent],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div
      class="gj-widget-root"
      [style.--gj-primary]="config().primary_color || '#1B4BB8'"
    >
      <gj-floating-button
        [isOpen]="isOpen()"
        [assistantName]="config().assistant_name"
        [position]="config().widget_position"
        (toggle)="openSidebar()"
      />

      <gj-chat-sidebar
        [config]="config()"
        [isOpen]="isOpen()"
        [messages]="messages()"
        [isLoading]="isLoading()"
        (close)="closeSidebar()"
        (resetChat)="resetConversation()"
        (sendMessage)="handleSendMessage($event)"
        (retryMessage)="handleRetry($event)"
      />
    </div>
  `,
  styles: [
    `
      :host {
        all: initial;
        font-family:
          'DM Sans', 'Plus Jakarta Sans', 'Noto Sans Malayalam', -apple-system,
          BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }

      .gj-widget-root {
        font-family:
          'DM Sans', 'Plus Jakarta Sans', 'Noto Sans Malayalam', -apple-system,
          BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: #0f172a;
        line-height: 1.5;
        box-sizing: border-box;
      }

      .gj-widget-root *,
      .gj-widget-root *::before,
      .gj-widget-root *::after,
      button,
      input,
      textarea {
        box-sizing: border-box;
        font-family: inherit;
      }
    `,
  ],
})
export class GjSchoolWidgetComponent implements OnInit, OnDestroy {
  private readonly widgetService = inject(ChatWidgetService);

  @Input() schoolCode = 'SCHOOL_001';
  @Input() apiUrl = 'http://127.0.0.1:8000';

  readonly isOpen = signal(false);
  readonly isLoading = signal(false);
  readonly messages = signal<ChatMessage[]>([]);
  readonly config = signal<SchoolWidgetConfig>(
    this.widgetService.getDefaultConfig('SCHOOL_001')
  );

  private sessionId = this.generateSessionId();
  private streamTimer: ReturnType<typeof setInterval> | null = null;
  private finalizeStreamFn: (() => void) | null = null;

  ngOnInit(): void {
    this.widgetService.setApiBaseUrl(this.apiUrl);
    this.config.set(this.widgetService.getDefaultConfig(this.schoolCode));

    this.widgetService.fetchWidgetConfig(this.schoolCode).subscribe({
      next: (schoolCfg) => this.config.set(schoolCfg),
      error: () => {
        // Keep safe default config
      },
    });
  }

  openSidebar(): void {
    this.isOpen.set(true);
  }

  closeSidebar(): void {
    this.isOpen.set(false);
  }

  resetConversation(): void {
    this.stopStreamTimer();
    this.finalizeStreamFn = null;
    this.messages.set([]);
    this.sessionId = this.generateSessionId();
  }

  handleSendMessage(payload: ChatSubmitPayload): void {
    const trimmed = payload.text.trim();
    const files = payload.files || [];
    if ((!trimmed && files.length === 0) || this.isLoading()) {
      return;
    }

    this.flushActiveStream();

    const history = this.messages()
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg: ChatMessage = {
      id: this.generateMessageId(),
      role: 'user',
      content: trimmed || 'Please review the attached file(s).',
      attachments: files.map((f) => f.name),
      timestamp: new Date(),
    };

    this.messages.update((prev) => [...prev, userMsg]);
    this.requestAiReply({ text: trimmed, files }, history);
  }

  handleRetry(payload: ChatSubmitPayload): void {
    if (this.isLoading()) {
      return;
    }
    this.flushActiveStream();
    this.messages.update((prev) => prev.filter((m) => !m.isError));
    const history = this.messages()
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));
    this.requestAiReply(payload, history);
  }

  private requestAiReply(
    payload: ChatSubmitPayload,
    history: Array<{ role: 'user' | 'assistant'; content: string }>
  ): void {
    this.isLoading.set(true);

    this.widgetService
      .sendMessage(
        this.schoolCode,
        payload.text,
        this.sessionId,
        history,
        payload.files
      )
      .subscribe({
        next: (res) => {
          this.sessionId = res.session_id || this.sessionId;
          this.isLoading.set(false);
          this.streamAssistantMessage(res.reply, res.sources || []);
        },
        error: (err) => {
          const errMsg: ChatMessage = {
            id: this.generateMessageId(),
            role: 'assistant',
            content:
              err?.error?.error?.message ||
              'Unable to reach the school assistant server right now. Please try again.',
            timestamp: new Date(),
            isError: true,
            retryPayload: payload,
          };
          this.messages.update((prev) => [...prev, errMsg]);
          this.isLoading.set(false);
        },
      });
  }

  private streamAssistantMessage(fullText: string, sources: string[]): void {
    this.flushActiveStream();

    const text = fullText || '';
    const tokens = text.match(/\S+\s*/g) ?? [text];
    if (tokens.length <= 2) {
      this.messages.update((prev) => [
        ...prev,
        {
          id: this.generateMessageId(),
          role: 'assistant',
          content: text,
          sources,
          timestamp: new Date(),
        },
      ]);
      return;
    }

    const msgId = this.generateMessageId();
    const initialStep = Math.max(1, Math.ceil(tokens.length / 42));
    let cursor = Math.min(tokens.length, initialStep);

    this.messages.update((prev) => [
      ...prev,
      {
        id: msgId,
        role: 'assistant',
        content: tokens.slice(0, cursor).join(''),
        sources: [],
        timestamp: new Date(),
        isStreaming: true,
      },
    ]);

    const finish = () => {
      this.stopStreamTimer();
      this.finalizeStreamFn = null;
      this.messages.update((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? { ...m, content: text, sources, isStreaming: false }
            : m
        )
      );
    };

    this.finalizeStreamFn = finish;

    this.streamTimer = setInterval(() => {
      cursor = Math.min(tokens.length, cursor + initialStep);
      if (cursor >= tokens.length) {
        finish();
        return;
      }
      const nextText = tokens.slice(0, cursor).join('');
      this.messages.update((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, content: nextText } : m))
      );
    }, 22);
  }

  private flushActiveStream(): void {
    if (this.finalizeStreamFn) {
      const fn = this.finalizeStreamFn;
      this.finalizeStreamFn = null;
      fn();
    } else {
      this.stopStreamTimer();
    }
  }

  private stopStreamTimer(): void {
    if (this.streamTimer) {
      clearInterval(this.streamTimer);
      this.streamTimer = null;
    }
  }

  ngOnDestroy(): void {
    this.stopStreamTimer();
    this.finalizeStreamFn = null;
  }

  private generateSessionId(): string {
    return 'sess_' + Math.random().toString(36).slice(2, 12);
  }

  private generateMessageId(): string {
    return 'msg_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }
}
