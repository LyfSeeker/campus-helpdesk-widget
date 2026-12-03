export interface SchoolWidgetConfig {
  school_code: string;
  school_name: string;
  board?: string;
  location?: string;
  assistant_name: string;
  assistant_subtitle: string;
  logo_url: string | null;
  primary_color: string;
  accent_color?: string;
  widget_position: 'bottom-right' | 'bottom-left';
  default_language: string;
  supported_languages: string[];
  welcome_message: string;
  suggested_questions: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  attachments?: string[];
  sources?: string[];
  timestamp: Date;
  isError?: boolean;
  isStreaming?: boolean;
  retryPayload?: ChatSubmitPayload;
}

export interface ChatSubmitPayload {
  text: string;
  files: File[];
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export interface ChatApiResponse {
  school_code: string;
  session_id: string;
  reply: string;
  sources: string[];
  answered: boolean;
  mode: string;
  timestamp: string;
}

export interface SchoolDocument {
  id: string;
  school_code: string;
  document_name: string;
  extension: string;
  file_size_bytes: number;
  chunk_count: number;
  status: string;
  preview: string;
  created_at: string;
}
