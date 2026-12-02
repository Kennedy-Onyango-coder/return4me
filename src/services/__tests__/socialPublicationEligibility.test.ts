import { describe, expect, it } from 'vitest';
import { shouldResumeFoundItemPublicationAfterAdminReview } from '../socialPublicationEligibility';

const eligible = {
  status: 'at_agent',
  flaggedForReview: false,
  verification_status: 'confirmed_as_reported',
  verified_category_id: 'national-id',
  locked_total_fee: 250,
};

describe('Admin review release to social publication', () => {
  it('resumes a verified item that was previously held and is now released', () => {
    expect(shouldResumeFoundItemPublicationAfterAdminReview(
      { ...eligible, flaggedForReview: true },
      eligible,
    )).toBe(true);
  });

  it('does not publish when the item was not previously held', () => {
    expect(shouldResumeFoundItemPublicationAfterAdminReview(eligible, eligible)).toBe(false);
  });

  it('does not publish before Agent custody or physical verification', () => {
    expect(shouldResumeFoundItemPublicationAfterAdminReview(
      { ...eligible, flaggedForReview: true },
      { ...eligible, status: 'awaiting_dropoff' },
    )).toBe(false);
    expect(shouldResumeFoundItemPublicationAfterAdminReview(
      { ...eligible, flaggedForReview: true },
      { ...eligible, verification_status: 'pending' },
    )).toBe(false);
  });

  it('does not publish while an Admin hold remains or no verified category exists', () => {
    expect(shouldResumeFoundItemPublicationAfterAdminReview(
      { ...eligible, flaggedForReview: true },
      { ...eligible, flaggedForReview: true },
    )).toBe(false);
    expect(shouldResumeFoundItemPublicationAfterAdminReview(
      { ...eligible, flaggedForReview: true },
      { ...eligible, verified_category_id: null },
    )).toBe(false);
    expect(shouldResumeFoundItemPublicationAfterAdminReview(
      { ...eligible, flaggedForReview: true },
      { ...eligible, locked_total_fee: null },
    )).toBe(false);
  });
});
