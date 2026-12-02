import 'dotenv/config';
import { pool, ensureSchemaUpToDate } from '../src/db/index.ts';
import { hashDocument } from '../src/services/documentHash.ts';
import { maskPublicName, maskPublicDocumentNumber, PUBLIC_CLUE_STYLES } from '../src/services/publicRecognition.ts';

const apply = process.argv.includes('--apply');
if (apply && !process.env.DOC_HASH_SALT) {
  throw new Error('Refusing to apply: DOC_HASH_SALT must be explicitly configured before legacy identifier migration.');
}
const databaseUrl = process.env.DATABASE_URL || '';
if (!databaseUrl || databaseUrl.includes('user:password@host') || databaseUrl.includes('dummy_user') || databaseUrl.includes('postgresql://host')) {
  throw new Error('Refusing to run against the in-memory mock or a placeholder DATABASE_URL. Configure the intended PostgreSQL database first.');
}

function parseClues(value: unknown): Record<string, string | null> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return value as Record<string, string | null>;
}

function hashAuditValue(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const normalized = value.trim();
  return /^[a-f0-9]{64}$/i.test(normalized) ? normalized : hashDocument(normalized);
}

async function main() {
  // Dry-run is read-only: it does not invoke the application's DDL synchronizer.
  // Apply mode may first bring additive schema columns up to date.
  if (apply) await ensureSchemaUpToDate(pool);
  const client = await pool.connect();
  try {
    const itemRows = await client.query(`
      SELECT id, ocr_extracted_number, ocr_extracted_name, verified_document_number,
             verified_name, document_number_hash, document_name_fuzzy,
             verified_document_number_clues
      FROM items
      WHERE ocr_extracted_number IS NOT NULL
         OR ocr_extracted_name IS NOT NULL
         OR verified_document_number IS NOT NULL
    `);
    const changesRows = await client.query(`
      SELECT id, field_name, original_value, verified_value
      FROM item_verification_changes
      WHERE field_name IN ('name', 'document_number')
    `);

    const itemUpdates = itemRows.rows.map((row: any) => {
      const verifiedNumber = typeof row.verified_document_number === 'string' && row.verified_document_number.trim()
        ? row.verified_document_number.trim()
        : null;
      // Unverified legacy OCR numbers are not promoted into matching hashes.
      // Existing Finder-confirmed hashes are preserved; physically verified
      // legacy numbers are re-HMACed with the explicitly configured salt.
      const documentNumberHash = verifiedNumber ? hashDocument(verifiedNumber) : (row.document_number_hash ?? null);
      const clues = verifiedNumber
        ? Object.fromEntries(PUBLIC_CLUE_STYLES.map(style => [style, maskPublicDocumentNumber(verifiedNumber, style)]))
        : parseClues(row.verified_document_number_clues);
      const nameSource = row.verified_name || row.ocr_extracted_name || null;
      const maskedName = nameSource ? maskPublicName(String(nameSource)) : (row.document_name_fuzzy ?? null);
      return {
        id: row.id,
        documentNumberHash,
        documentNameFuzzy: maskedName,
        clues,
      };
    });

    const changeUpdates = changesRows.rows.map((row: any) => ({
      id: row.id,
      original: hashAuditValue(row.original_value),
      verified: hashAuditValue(row.verified_value),
    })).filter((row: any) => row.original !== null || row.verified !== null);

    const report = {
      mode: apply ? 'APPLY' : 'DRY RUN',
      legacyItemRows: itemUpdates.length,
      identityAuditRows: changeUpdates.length,
      plaintextDocumentNumbersToClear: itemRows.rows.filter((row: any) => row.ocr_extracted_number || row.verified_document_number).length,
      plaintextFinderNamesToClear: itemRows.rows.filter((row: any) => row.ocr_extracted_name).length,
    };
    console.log(JSON.stringify(report, null, 2));

    if (!apply) {
      console.log('Dry run only. Review the counts and take a verified database backup before re-running with --apply.');
      return;
    }

    await client.query('BEGIN');
    for (const row of itemUpdates) {
      await client.query(`
        UPDATE items
        SET document_number_hash = $1,
            document_name_fuzzy = $2,
            verified_document_number_clues = $3::jsonb,
            ocr_extracted_number = NULL,
            ocr_extracted_name = NULL,
            verified_document_number = NULL
        WHERE id = $4
      `, [row.documentNumberHash, row.documentNameFuzzy, JSON.stringify(row.clues), row.id]);
    }
    for (const row of changeUpdates) {
      await client.query(`
        UPDATE item_verification_changes
        SET original_value = $1, verified_value = $2
        WHERE id = $3
      `, [row.original, row.verified, row.id]);
    }
    await client.query('COMMIT');
    console.log('Legacy identifier scrub committed. No plaintext values were printed.');
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { /* preserve original error */ }
    throw error;
  } finally {
    client.release();
  }
}

main().catch(async error => {
  console.error('Legacy document-identifier migration failed safely:', error instanceof Error ? error.message : 'Unknown error');
  process.exitCode = 1;
});
