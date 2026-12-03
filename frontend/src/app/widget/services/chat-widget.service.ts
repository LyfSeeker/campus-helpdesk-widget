import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import {
  ApiEnvelope,
  ChatApiResponse,
  SchoolDocument,
  SchoolWidgetConfig,
} from '../models/widget.models';

@Injectable({
  providedIn: 'root',
})
export class ChatWidgetService {
  private readonly http = inject(HttpClient);
  private apiBaseUrl = 'http://127.0.0.1:8000';

  setApiBaseUrl(url: string): void {
    this.apiBaseUrl = url.replace(/\/+$/, '');
  }

  getDefaultConfig(schoolCode: string): SchoolWidgetConfig {
    return {
      school_code: schoolCode,
      school_name: 'ABC Public School',
      location: 'Irinjalakuda, Thrissur, Kerala',
      assistant_name: 'ABC Public School',
      assistant_subtitle: '',
      logo_url: '/assets/abc-school-logo.svg',
      primary_color: '#1B4BB8',
      widget_position: 'bottom-right',
      default_language: 'en',
      supported_languages: ['en', 'ml'],
      welcome_message:
        'Hi there! Welcome to ABC Public School, Irinjalakuda. How can we help you today? Feel free to ask about admissions, fees, timings, bus routes, or facilities.',
      suggested_questions: [
        'Admission Information',
        'Fee Structure',
        'School Timings',
        'School Facilities',
        'Bus Routes & Transport',
        'Contact & Location',
      ],
    };
  }

  fetchWidgetConfig(schoolCode: string): Observable<SchoolWidgetConfig> {
    return this.http
      .get<ApiEnvelope<SchoolWidgetConfig>>(
        `${this.apiBaseUrl}/api/widget/config`,
        { params: { school: schoolCode } }
      )
      .pipe(
        map((res) => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message || 'Unable to load school config.');
          }
          return res.data;
        }),
        catchError((err) => throwError(() => err))
      );
  }

  sendMessage(
    schoolCode: string,
    message: string,
    sessionId: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }> = [],
    files: File[] = []
  ): Observable<ChatApiResponse> {
    let body: FormData | Record<string, unknown>;

    if (files.length > 0) {
      const formData = new FormData();
      formData.append('school_code', schoolCode);
      formData.append('message', message);
      formData.append('session_id', sessionId);
      formData.append('history', JSON.stringify(history));
      files.forEach((f) => formData.append('files[]', f));
      body = formData;
    } else {
      body = {
        school_code: schoolCode,
        message,
        session_id: sessionId,
        history,
      };
    }

    return this.http
      .post<ApiEnvelope<ChatApiResponse>>(`${this.apiBaseUrl}/api/chat`, body)
      .pipe(
        map((res) => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message || 'Failed to get AI response.');
          }
          return res.data;
        }),
        catchError((err) => throwError(() => err))
      );
  }

  listDocuments(schoolCode: string): Observable<SchoolDocument[]> {
    return this.http
      .get<ApiEnvelope<SchoolDocument[]>>(`${this.apiBaseUrl}/api/documents`, {
        params: { school_code: schoolCode },
      })
      .pipe(
        map((res) => (res.success && res.data ? res.data : [])),
        catchError((err) => throwError(() => err))
      );
  }

  uploadDocument(
    schoolCode: string,
    file: File,
    documentName?: string
  ): Observable<SchoolDocument> {
    const formData = new FormData();
    formData.append('school_code', schoolCode);
    formData.append('file', file);
    if (documentName && documentName.trim()) {
      formData.append('document_name', documentName.trim());
    }

    return this.http
      .post<ApiEnvelope<SchoolDocument>>(
        `${this.apiBaseUrl}/api/documents/upload`,
        formData
      )
      .pipe(
        map((res) => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message || 'Upload failed.');
          }
          return res.data;
        }),
        catchError((err) => throwError(() => err))
      );
  }

  deleteDocument(schoolCode: string, docId: string): Observable<void> {
    return this.http
      .delete<ApiEnvelope<unknown>>(
        `${this.apiBaseUrl}/api/documents/${encodeURIComponent(docId)}`,
        { params: { school_code: schoolCode } }
      )
      .pipe(
        map(() => void 0),
        catchError((err) => throwError(() => err))
      );
  }
}
