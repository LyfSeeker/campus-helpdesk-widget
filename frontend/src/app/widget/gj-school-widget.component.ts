import {
  Component,
  Input,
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
export class GjSchoolWidgetComponent implements OnInit {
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
    this.messages.set([]);
    this.sessionId = this.generateSessionId();
  }

  handleSendMessage(payload: ChatSubmitPayload): void {
    const trimmed = payload.text.trim();
    const files = payload.files || [];
    if ((!trimmed && files.length === 0) || this.isLoading()) {
      return;
    }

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
          const aiMsg: ChatMessage = {
            id: this.generateMessageId(),
            role: 'assistant',
            content: res.reply,
            sources: res.sources,
            timestamp: new Date(),
          };
          this.messages.update((prev) => [...prev, aiMsg]);
          this.isLoading.set(false);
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

  private generateSessionId(): string {
    return 'sess_' + Math.random().toString(36).slice(2, 12);
  }

  private generateMessageId(): string {
    return 'msg_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }
}
