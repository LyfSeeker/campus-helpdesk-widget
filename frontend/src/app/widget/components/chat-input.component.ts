import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatSubmitPayload } from '../models/widget.models';

@Component({
  selector: 'gj-chat-input',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="gj-input-footer">
      <!-- Always-visible, small & simple Quick Topics bar -->
      @if (suggestedQuestions.length > 0) {
        <div class="gj-quick-strip" role="region" aria-label="Quick topics">
          @for (question of suggestedQuestions; track question) {
            <button
              type="button"
              class="gj-quick-pill"
              [disabled]="disabled"
              (click)="selectQuestion.emit(question)"
            >
              {{ question }}
            </button>
          }
        </div>
      }

      @if (attachedFiles.length > 0) {
        <div class="gj-pending-files">
          @for (file of attachedFiles; track file.name + file.size; let idx = $index) {
            <div class="gj-file-chip">
              <svg viewBox="0 0 16 16" fill="none" class="gj-file-ico" aria-hidden="true">
                <path d="M4 1.8H9.5L12.5 4.8V14.2H4V1.8Z" stroke="currentColor" stroke-width="1.3" />
              </svg>
              <span class="gj-file-name">{{ file.name }}</span>
              <button
                type="button"
                class="gj-file-remove"
                aria-label="Remove attachment"
                (click)="removeFile(idx)"
              >
                ×
              </button>
            </div>
          }
        </div>
      }

      @if (fileWarning) {
        <div class="gj-file-warning">{{ fileWarning }}</div>
      }

      <div class="gj-input-dock" [class.gj-input-disabled]="disabled">
        <input
          #fileInputRef
          type="file"
          class="gj-file-hidden"
          multiple
          accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
          (change)="onFilesPicked($event)"
        />

        <button
          type="button"
          class="gj-attach-btn"
          aria-label="Attach files"
          title="Attach PDF, DOCX, TXT, or image"
          [disabled]="disabled || attachedFiles.length >= 3"
          (click)="fileInputRef.click()"
        >
          <svg viewBox="0 0 20 20" fill="none" class="gj-attach-icon" aria-hidden="true">
            <path
              d="M14.5 9.5L8.6 15.4C7.2 16.8 4.9 16.8 3.5 15.4C2.1 14 2.1 11.7 3.5 10.3L10.6 3.2C11.5 2.3 13 2.3 13.9 3.2C14.8 4.1 14.8 5.6 13.9 6.5L7.3 13.1C6.8 13.6 6.1 13.6 5.6 13.1C5.1 12.6 5.1 11.9 5.6 11.4L11.2 5.8"
              stroke="currentColor"
              stroke-width="1.65"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>

        <textarea
          #textareaRef
          class="gj-textarea"
          rows="1"
          maxlength="1000"
          placeholder="Ask a question about the school…"
          aria-label="Ask a question"
          [(ngModel)]="draft"
          [disabled]="disabled"
          (input)="autoResize()"
          (keydown)="onKeyDown($event)"
        ></textarea>

        <button
          type="button"
          class="gj-send-btn"
          aria-label="Send message"
          [disabled]="disabled || (draft.trim().length === 0 && attachedFiles.length === 0)"
          (click)="submit()"
        >
          <svg viewBox="0 0 20 20" fill="none" class="gj-send-icon" aria-hidden="true">
            <path
              d="M4 10H16M16 10L11 5M16 10L11 15"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        font-family: inherit;
      }

      button,
      input,
      textarea {
        font-family: inherit;
      }

      .gj-input-footer {
        flex-shrink: 0;
        background: #ffffff;
        border-top: 1px solid #e4e7ec;
        padding: 9px 14px calc(10px + env(safe-area-inset-bottom, 0px));
      }

      .gj-quick-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 9px;
      }

      .gj-quick-pill {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        color: #334155;
        font-size: 11.75px;
        font-weight: 500;
        letter-spacing: -0.01em;
        line-height: 1.25;
        padding: 5px 10px;
        border-radius: 999px;
        cursor: pointer;
        white-space: nowrap;
        transition:
          border-color 0.16s ease,
          background-color 0.16s ease,
          color 0.16s ease,
          transform 0.14s ease;
      }

      .gj-quick-pill:hover:not(:disabled) {
        background: #eff6ff;
        border-color: var(--gj-primary, #1b4bb8);
        color: var(--gj-primary, #1b4bb8);
        transform: translateY(-1px);
      }

      .gj-quick-pill:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }

      .gj-pending-files {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 8px;
      }

      .gj-file-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        max-width: 100%;
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        color: #1e3a8a;
        font-size: 12px;
        font-weight: 500;
        padding: 4px 8px;
        border-radius: 8px;
      }

      .gj-file-ico {
        width: 13px;
        height: 13px;
        flex-shrink: 0;
        color: var(--gj-primary, #2563eb);
      }

      .gj-file-name {
        max-width: 190px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .gj-file-remove {
        border: none;
        background: transparent;
        color: #475569;
        font-size: 15px;
        line-height: 1;
        cursor: pointer;
        padding: 0 2px;
      }

      .gj-file-remove:hover {
        color: #b91c1c;
      }

      .gj-file-warning {
        font-size: 11.5px;
        color: #b91c1c;
        margin-bottom: 6px;
      }

      .gj-input-dock {
        display: flex;
        align-items: flex-end;
        gap: 6px;
        background: #f8fafc;
        border: 1.5px solid #e2e8f0;
        border-radius: 16px;
        padding: 6px;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
        transition:
          border-color 0.16s ease,
          background-color 0.16s ease,
          box-shadow 0.16s ease;
      }

      .gj-input-dock:focus-within {
        background: #ffffff;
        border-color: var(--gj-primary, #1b4bb8);
        box-shadow: 0 0 0 3px rgba(27, 75, 184, 0.12);
      }

      .gj-input-dock.gj-input-disabled {
        opacity: 0.72;
      }

      .gj-file-hidden {
        display: none;
      }

      .gj-attach-btn {
        width: 34px;
        height: 36px;
        flex-shrink: 0;
        border: none;
        border-radius: 10px;
        background: transparent;
        color: #64748b;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background-color 0.15s ease, color 0.15s ease;
      }

      .gj-attach-btn:hover:not(:disabled) {
        background: #e2e8f0;
        color: var(--gj-primary, #2563eb);
      }

      .gj-attach-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .gj-attach-icon {
        width: 18px;
        height: 18px;
      }

      .gj-textarea {
        flex: 1 1 auto;
        border: none;
        background: transparent;
        resize: none;
        outline: none;
        font-size: 13.75px;
        line-height: 1.45;
        color: #0f172a;
        max-height: 110px;
        padding: 6px 2px;
        overflow-y: auto;
      }

      .gj-textarea::placeholder {
        color: #94a3b8;
      }

      .gj-send-btn {
        width: 36px;
        height: 36px;
        flex-shrink: 0;
        border: none;
        border-radius: 12px;
        background: linear-gradient(
          135deg,
          #163e99 0%,
          var(--gj-primary, #1b4bb8) 55%,
          #2b66df 100%
        );
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: transform 0.15s ease, filter 0.15s ease;
      }

      .gj-send-btn:hover:not(:disabled) {
        filter: brightness(1.08);
        transform: translateY(-1px);
      }

      .gj-send-btn:disabled {
        background: #cbd5e1;
        cursor: not-allowed;
      }

      .gj-send-icon {
        width: 18px;
        height: 18px;
      }

      @media (max-width: 640px) {
        .gj-quick-strip {
          flex-wrap: nowrap;
          overflow-x: auto;
          scrollbar-width: none;
          padding-bottom: 2px;
        }

        .gj-quick-strip::-webkit-scrollbar {
          display: none;
        }
      }
    `,
  ],
})
export class ChatInputComponent {
  @Input() disabled = false;
  @Input() suggestedQuestions: string[] = [];
  @Output() sendMessage = new EventEmitter<ChatSubmitPayload>();
  @Output() selectQuestion = new EventEmitter<string>();

  @ViewChild('textareaRef') private textareaRef?: ElementRef<HTMLTextAreaElement>;
  draft = '';
  attachedFiles: File[] = [];
  fileWarning = '';

  onFilesPicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const picked = Array.from(input.files || []);
    input.value = '';
    this.fileWarning = '';

    for (const file of picked) {
      if (this.attachedFiles.length >= 3) {
        this.fileWarning = 'Maximum 3 files per message.';
        break;
      }
      if (file.size > 10 * 1024 * 1024) {
        this.fileWarning = `"${file.name}" exceeds the 10 MB limit.`;
        continue;
      }
      this.attachedFiles.push(file);
    }
  }

  removeFile(index: number): void {
    this.attachedFiles.splice(index, 1);
    this.fileWarning = '';
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.submit();
    }
  }

  submit(): void {
    const trimmed = this.draft.trim();
    if ((!trimmed && this.attachedFiles.length === 0) || this.disabled) {
      return;
    }
    this.sendMessage.emit({
      text: trimmed,
      files: [...this.attachedFiles],
    });
    this.draft = '';
    this.attachedFiles = [];
    this.fileWarning = '';
    if (this.textareaRef?.nativeElement) {
      this.textareaRef.nativeElement.style.height = 'auto';
    }
  }

  autoResize(): void {
    const el = this.textareaRef?.nativeElement;
    if (!el) {
      return;
    }
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 110)}px`;
  }
}
