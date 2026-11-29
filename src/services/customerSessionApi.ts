/**
 * CUSTOMER SESSION IDENTITY CLIENT
 * ================================
 * A minimal browser-side read of the current customer's safe session identity.
 *
 * The server remains the authority: the id is read from the httpOnly-cookie
 * authenticated /api/customer/me response and is never accepted from form input.
 * This helper exists so UI components can scope temporary browser data without
 * embedding authentication requests in the reporting wizard itself.
 */

export async function getAuthenticatedCustomerId(): Promise<string | null> {
  try {
    const response = await fetch('/api/customer/me', { credentials: 'same-origin' });
    if (!response.ok) return null;
    const body = await response.json().catch(() => null);
    const customerId = body?.customer?.id;
    return typeof customerId === 'string' && customerId.trim()
      ? customerId.trim()
      : null;
  } catch {
    return null;
  }
}
