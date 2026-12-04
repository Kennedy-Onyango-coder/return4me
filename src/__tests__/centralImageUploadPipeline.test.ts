import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('all application image uploads share the optimized storage boundary', () => {
  it('normalizes every accepted upload to WebP before storage', () => {
    const storage = read('src/services/storage.ts');
    expect(storage).toContain('optimizeImageBuffer(buffer, prefix)');
    expect(storage).toContain("ContentType: 'image/webp'");
    expect(storage).toContain('.webp');
    expect(storage).toContain('CacheControl:');
  });

  it('routes agent, finder, claimant and dispute image uploads through the same service', () => {
    const callers = [
      'src/server.ts',
      'src/routes/agentOps.ts',
      'src/routes/claims.ts',
      'src/routes/finderReport.ts',
    ];
    for (const file of callers) {
      expect(read(file), file).toContain('uploadBase64Image');
    }
    expect(read('src/routes/finderReport.ts')).toContain("'items'");
    expect(read('src/routes/finderReport.ts')).toContain("'sensitive-previews'");
    expect(read('src/routes/claims.ts')).toContain("'id-proofs'");
    expect(read('src/routes/agentOps.ts')).toContain("'handover-evidence'");
    const social = read('src/services/social.ts');
    expect(social.match(/toSocialJpegBuffer\(sourceImageBuffer\)/g)?.length).toBe(3);
    expect(read('src/server.ts')).toContain("'dispute-evidence'");
  });
});
