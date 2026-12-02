export interface PublicationReviewItem {
  status?: string | null;
  flaggedForReview?: boolean | null;
  verification_status?: string | null;
  verified_category_id?: string | null;
  locked_total_fee?: number | string | null;
}

/**
 * The Admin release path may resume publication only when it clears an
 * existing hold on an item that has already reached Agent custody and has a
 * physically verified category. SocialService performs the remaining
 * fail-closed checks (locked fee, disputes, global pause and idempotency).
 */
export function shouldResumeFoundItemPublicationAfterAdminReview(
  before: PublicationReviewItem | null | undefined,
  after: PublicationReviewItem | null | undefined,
): boolean {
  return Boolean(
    before?.flaggedForReview === true &&
    before.status === 'at_agent' &&
    after?.status === 'at_agent' &&
    after.flaggedForReview !== true &&
    ['confirmed_as_reported', 'corrected'].includes(after.verification_status || '') &&
    after.verified_category_id &&
    Number.isFinite(Number(after.locked_total_fee)) &&
    Number(after.locked_total_fee) > 0,
  );
}
