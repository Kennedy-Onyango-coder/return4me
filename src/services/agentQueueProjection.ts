import type { Agent } from '../db/database';
import type { AgentQueueSelf } from '../types/agent';

// Explicit self-DTO projection. The only media value accepted here is a
// separately resolved, expiring shop-photo URL. Never serialize the database
// storage key, the private ID-document URL, or unrelated KYC/account fields.
export function toAgentQueueSelf(agent: Agent, shopPhotoUrl: string | null = null): AgentQueueSelf {
  return {
    business_name: agent.business_name,
    location_address: agent.location_address,
    payout_method_type: agent.payout_method_type,
    mpesa_till_or_paybill: agent.mpesa_till_or_paybill,
    shop_photo_url: shopPhotoUrl,
    has_shop_photo: Boolean(agent.shop_photo_url),
    has_id_document: Boolean(agent.id_document_photo_url),
  };
}
