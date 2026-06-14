import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

const API_BASE = `${environment.apiUrl}/api/v1/graph`;

export interface CanonicalEntity {
  id: number;
  canonical_name: string;
  entity_type: string;
  sector?: string | null;
  ticker?: string | null;
  isin?: string | null;
  description?: string | null;
  confidence: number;
  created_at: string;
  updated_at: string;
}

export interface EntityAlias {
  id: number;
  canonical_id: number;
  alias: string;
  alias_type: string;
  confidence: number;
  source?: string | null;
  first_seen_at: string;
  last_seen_at: string;
}

export interface CanonicalEntityDetail extends CanonicalEntity {
  aliases: EntityAlias[];
  metrics?: GraphMetric | null;
}

export interface GraphEvent {
  id: number;
  extraction_id: number;
  news_id: number;
  event_type_raw?: string | null;
  sentiment?: string | null;
  confidence?: number | null;
  importance?: number | null;
  evidence_span?: string | null;
  event_date?: string | null;
  article_date?: string | null;
  metadata?: any;
  created_at: string;
}

export interface Relationship {
  id: number;
  source_entity: number;
  target_entity: number;
  relation_type: string;
  weight: number;
  confidence: number;
  first_seen_at?: string | null;
  last_seen_at: string;
  source_count: number;
  metadata?: any;
}

export interface GraphMetric {
  entity_id: number;
  pagerank: number;
  degree_centrality: number;
  betweenness: number;
  mention_velocity: number;
  sentiment_score: number;
  sentiment_velocity: number;
  cluster_id?: number | null;
  computed_at: string;
}

export interface GraphData {
  entities: CanonicalEntity[];
  relationships: Relationship[];
  metrics?: Record<number, GraphMetric>;
}

export interface EntitySearchParams {
  query?: string;
  entity_type?: string;
  sector?: string;
  ticker?: string;
  limit?: number;
  offset?: number;
}

export interface EntityMergeRequest {
  source_ids: number[];
  target_id: number;
  merge_metadata?: any;
}

export interface RelationshipOverrideRequest {
  relationship_id: number;
  relation_type?: string;
  weight?: number;
  confidence?: number;
}

@Injectable({ providedIn: 'root' })
export class GraphService {
  private readonly http = inject(HttpClient);

  searchEntities(params: EntitySearchParams): Observable<CanonicalEntity[]> {
    let httpParams = new HttpParams();
    if (params.query) httpParams = httpParams.set('query', params.query);
    if (params.entity_type) httpParams = httpParams.set('entity_type', params.entity_type);
    if (params.sector) httpParams = httpParams.set('sector', params.sector);
    if (params.ticker) httpParams = httpParams.set('ticker', params.ticker);
    if (params.limit) httpParams = httpParams.set('limit', params.limit);
    if (params.offset) httpParams = httpParams.set('offset', params.offset);
    return this.http.get<CanonicalEntity[]>(`${API_BASE}/entities`, { params: httpParams });
  }

  getEntity(entityId: number): Observable<CanonicalEntityDetail> {
    return this.http.get<CanonicalEntityDetail>(`${API_BASE}/entities/${entityId}`);
  }

  getEntityGraph(entityId: number, depth?: number, minWeight?: number): Observable<GraphData> {
    let httpParams = new HttpParams();
    if (depth) httpParams = httpParams.set('depth', depth);
    if (minWeight) httpParams = httpParams.set('min_weight', minWeight);
    return this.http.get<GraphData>(`${API_BASE}/entities/${entityId}/graph`, { params: httpParams });
  }

  getEntityEvents(entityId: number, limit?: number, offset?: number): Observable<GraphEvent[]> {
    let httpParams = new HttpParams();
    if (limit) httpParams = httpParams.set('limit', limit);
    if (offset) httpParams = httpParams.set('offset', offset);
    return this.http.get<GraphEvent[]>(`${API_BASE}/entities/${entityId}/events`, { params: httpParams });
  }

  getEntityMetrics(entityId: number): Observable<GraphMetric> {
    return this.http.get<GraphMetric>(`${API_BASE}/entities/${entityId}/metrics`);
  }

  getEntityRelationships(entityId: number, relationType?: string): Observable<Relationship[]> {
    let httpParams = new HttpParams();
    if (relationType) httpParams = httpParams.set('relation_type', relationType);
    return this.http.get<Relationship[]>(`${API_BASE}/entities/${entityId}/relationships`, { params: httpParams });
  }

  getGraphSummary(): Observable<any> {
    return this.http.get<any>(`${API_BASE}/summary`);
  }

  getTopInfluencers(limit?: number): Observable<any[]> {
    let httpParams = new HttpParams();
    if (limit) httpParams = httpParams.set('limit', limit);
    return this.http.get<any[]>(`${API_BASE}/influence`, { params: httpParams });
  }

  getInfluencePath(sourceId: number, targetId: number): Observable<any> {
    return this.http.get<any>(`${API_BASE}/influence/path`, {
      params: new HttpParams().set('source_id', sourceId).set('target_id', targetId),
    });
  }

  triggerIncrementalPipeline(): Observable<any> {
    return this.http.post<any>(`${API_BASE}/pipeline/run-incremental`, {});
  }

  triggerFullPipeline(): Observable<any> {
    return this.http.post<any>(`${API_BASE}/pipeline/run-full`, {});
  }

  reprocessExtraction(extractionId: number): Observable<any> {
    return this.http.post<any>(`${API_BASE}/pipeline/reprocess/${extractionId}`, {});
  }

  getPipelineStatus(): Observable<any> {
    return this.http.get<any>(`${API_BASE}/pipeline/status`);
  }

  mergeEntities(request: EntityMergeRequest): Observable<any> {
    return this.http.post<any>(`${API_BASE}/admin/merge-entities`, request);
  }

  overrideRelationship(request: RelationshipOverrideRequest): Observable<any> {
    const params = new HttpParams().set('relationship_id', request.relationship_id);
    return this.http.put<any>(`${API_BASE}/admin/relationships/${request.relationship_id}`, request, { params });
  }
}
