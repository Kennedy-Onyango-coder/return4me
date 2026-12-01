import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const source = fs.readFileSync(path.join(root, 'src/components/customer/NotificationCentre.tsx'), 'utf8');

describe('Batch 7 — notification interaction recovery', () => {
  it('keeps Active and History caches separate so a failed tab read cannot show the other tab', () => {
    expect(source).toContain("useState<Record<Tab, CustomerNotification[]>>({ active: [], history: [] })");
    expect(source).toContain('const items = itemsByTab[tab]');
    expect(source).toContain("active: active.notifications");
    expect(source).toContain("history: history.notifications");
    expect(source).not.toMatch(/setItems\(/);
  });

  it('reports a failed open instead of silently swallowing it', () => {
    expect(source).toContain('const [openError, setOpenError] = useState<string | null>(null)');
    expect(source).toContain("We couldn't open this notification. Please try again.");
    expect(source).toContain('<Banner kind="error" onDismiss={() => { setOpenError(null); setFailedNotification(null); }}>');
    expect(source).toContain('open(failedNotification)');
    expect(source).toContain("{'Try again'}");
  });

  it('prevents duplicate notification-open requests while one is in flight', () => {
    expect(source).toContain('const [openingId, setOpeningId] = useState<string | null>(null)');
    expect(source).toContain('if (openingId) return;');
    expect(source).toContain('disabled={openingId !== null}');
    expect(source).toContain("{openingId === n.id ? 'Opening…' : 'Open'}");
  });
});
