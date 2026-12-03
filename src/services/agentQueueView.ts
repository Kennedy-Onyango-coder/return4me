import { administrativeUnitById } from '../config/kenyaAdministrativeUnits';
import { normalizeFoundItemAttributes } from './foundItemAttributes';

export interface AgentQueueItemView {
  id: string; title: string; item_title: string | null; description: string | null;
  category_id: string | null; category_name: string | null;
  finder_selected_category_id: string | null; finder_selected_category_name: string | null;
  suggested_category_id: string | null; suggested_category_name: string | null;
  verified_category_id: string | null; category_suggestion_confidence: number | null;
  reported_document_type: string | null; item_attributes: Record<string, string>;
  found_date: string | null;
  photo_url: string | null; location_description: string; county: string | null;
  found_area: string; found_area_details: string | null; created_at: string; status: string;
  is_sensitive_document: boolean; isDescriptionOnly: boolean; flaggedForReview: boolean;
  verification_status: string; rejection_reason: string | null;
}

/** Strict Agent projection; never spread a raw database item into the queue API. */
export function toAgentQueueItemView(item: any, categoryNames: Record<string, string> = {}): AgentQueueItemView {
  const categoryName = (id: unknown): string | null => typeof id === 'string' ? categoryNames[id] ?? null : null;
  const selectedId = item.finder_selected_category_id ?? null;
  const suggestedId = item.suggested_category_id ?? null;
  const verifiedId = item.verified_category_id ?? null;
  const itemName = typeof item.item_name === 'string' ? item.item_name.trim() : '';
  const description = typeof item.description === 'string' ? item.description : null;
  const confidence = item.category_suggestion_confidence === null || item.category_suggestion_confidence === undefined
    ? null : (Number.isFinite(Number(item.category_suggestion_confidence)) ? Number(item.category_suggestion_confidence) : null);
  return {
    id: String(item.id), title: itemName || description || 'Found item', item_title: itemName || null, description,
    category_id: item.category_id ?? null,
    category_name: categoryName(verifiedId || selectedId || suggestedId || item.category_id),
    finder_selected_category_id: selectedId, finder_selected_category_name: categoryName(selectedId),
    suggested_category_id: suggestedId, suggested_category_name: categoryName(suggestedId),
    verified_category_id: verifiedId, category_suggestion_confidence: confidence,
    reported_document_type: item.reported_document_type ?? null,
    found_date: item.found_date ?? null,
    item_attributes: normalizeFoundItemAttributes(item.item_attributes) as Record<string, string>,
    photo_url: item.photo_url ?? null, location_description: String(item.location_description || ''),
    county: item.found_county ?? null, found_area: String(item.location_description || ''),
    found_area_details: administrativeUnitById(item.administrative_unit_id)?.name ?? null,
    created_at: String(item.created_at || ''), status: String(item.status || ''),
    is_sensitive_document: item.is_sensitive_document !== false, isDescriptionOnly: Boolean(item.isDescriptionOnly),
    flaggedForReview: Boolean(item.flaggedForReview), verification_status: String(item.verification_status || 'pending'),
    rejection_reason: item.rejection_reason ?? null,
  };
}
