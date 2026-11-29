import { describe, expect, it } from 'vitest';
import { renderSendLostReportSubmittedEmail } from '../services/email';
import { getNotificationPolicy } from '../config/notificationEvents';

describe('L-02 lost-report submission email', () => {
  it('uses the email-only transactional event policy', () => {
    expect(getNotificationPolicy('LOST_REPORT_SUBMITTED')).toMatchObject({
      eventType: 'LOST_REPORT_SUBMITTED',
      channel: 'email',
      priority: 'transactional',
      recipientKind: 'customer',
      templateId: 'lost_report_submitted',
      retryClass: 'reconstructable',
    });
  });

  it('confirms receipt without exposing private report details or claiming recovery', () => {
    const rendered = renderSendLostReportSubmittedEmail('Black leather wallet', 'LR-ABC123');
    expect(rendered.subject).toContain('Lost Item Report Was Received');
    expect(rendered.body).toContain('Black leather wallet');
    expect(rendered.body).toContain('LR-ABC123');
    expect(rendered.body).toContain('possible match');
    expect(rendered.body).toContain('does not confirm ownership');
    expect(rendered.body).not.toContain('document_number');
    expect(rendered.body).not.toContain('latitude');
    expect(rendered.body).not.toContain('longitude');
    expect(rendered.body).not.toContain('finder_phone');
  });
});
