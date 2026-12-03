import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { ApiEnvelope } from '../widget/models/widget.models';

export interface SmartSearchResult {
  found: boolean;
  headline: string;
  summary: string;
  highlights: string[];
  sources: string[];
  related_links: Array<{ label: string; anchor: string }>;
  mode: string;
}

export interface AdmissionPlanResult {
  annual_fee_summary: string;
  transport_note: string;
  required_documents: string[];
  next_steps: string;
}

export interface NoticeSummaryResult {
  title: string;
  summary: string;
  key_points: string[];
}

@Injectable({
  providedIn: 'root',
})
export class SmartSiteService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = 'http://127.0.0.1:8000';

  smartSearch(query: string): Observable<SmartSearchResult> {
    return this.http
      .post<ApiEnvelope<SmartSearchResult>>(`${this.apiBaseUrl}/api/smart-search`, {
        school_code: 'SCHOOL_001',
        query,
      })
      .pipe(
        map((res) => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message || 'Search failed.');
          }
          return res.data;
        })
      );
  }

  getAdmissionPlan(
    grade: string,
    pickupArea: string,
    notes: string
  ): Observable<AdmissionPlanResult> {
    return this.http
      .post<ApiEnvelope<AdmissionPlanResult>>(
        `${this.apiBaseUrl}/api/smart-tools/admission-plan`,
        {
          school_code: 'SCHOOL_001',
          grade,
          pickup_area: pickupArea,
          notes,
        }
      )
      .pipe(
        map((res) => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message || 'Could not generate plan.');
          }
          return res.data;
        })
      );
  }

  summarizeNotice(
    noticeText: string,
    language: 'en' | 'ml',
    file?: File | null
  ): Observable<NoticeSummaryResult> {
    const fd = new FormData();
    fd.append('school_code', 'SCHOOL_001');
    fd.append('notice_text', noticeText);
    fd.append('language', language);
    if (file) {
      fd.append('file', file);
    }

    return this.http
      .post<ApiEnvelope<NoticeSummaryResult>>(
        `${this.apiBaseUrl}/api/smart-tools/summarize-notice`,
        fd
      )
      .pipe(
        map((res) => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message || 'Could not summarize notice.');
          }
          return res.data;
        })
      );
  }
}
