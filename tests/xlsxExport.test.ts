import { describe, expect, test } from 'bun:test';
import {
  buildDrayageSandboxXlsx,
  buildXlsxWorkbook,
  columnIndexToLetter,
  crc32,
  escapeXml,
  sanitizeFormulaCell
} from '../src/lib/utils/xlsxExport';

/**
 * Minimal ZIP STORE reader used in tests to verify every entry's header,
 * CRC-32 checksum, and UTF-8 XML contents independently.
 */
function parseZipStore(buf: Uint8Array): Map<string, string> {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const decoder = new TextDecoder('utf-8');
  const entries = new Map<string, string>();

  // Locate EOCD signature 0x06054b50 from end
  let eocdPos = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  expect(eocdPos).toBeGreaterThan(0);

  const entryCount = view.getUint16(eocdPos + 10, true);
  const cdOffset = view.getUint32(eocdPos + 16, true);

  let cursor = cdOffset;
  for (let i = 0; i < entryCount; i++) {
    expect(view.getUint32(cursor, true)).toBe(0x02014b50);
    const method = view.getUint16(cursor + 10, true);
    expect(method).toBe(0); // STORE
    const expectedCrc = view.getUint32(cursor + 16, true);
    const compSize = view.getUint32(cursor + 20, true);
    const uncompSize = view.getUint32(cursor + 24, true);
    expect(compSize).toBe(uncompSize);

    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(buf.subarray(cursor + 46, cursor + 46 + nameLen));

    // Verify Local File Header matches
    expect(view.getUint32(localOffset, true)).toBe(0x04034b50);
    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const payload = buf.subarray(dataStart, dataStart + uncompSize);

    // Verify IEEE 802.3 CRC-32 integrity
    expect(crc32(payload)).toBe(expectedCrc);
    entries.set(name, decoder.decode(payload));

    cursor += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

describe('Zero-dep OOXML (.xlsx) generator & security guards', () => {
  test('computes standard IEEE 802.3 CRC-32 ("123456789" === 0xCBF43926)', () => {
    const bytes = new TextEncoder().encode('123456789');
    expect(crc32(bytes)).toBe(0xcbf43926);
  });

  test('converts Excel column indices cleanly past Z', () => {
    expect(columnIndexToLetter(0)).toBe('A');
    expect(columnIndexToLetter(25)).toBe('Z');
    expect(columnIndexToLetter(26)).toBe('AA');
    expect(columnIndexToLetter(27)).toBe('AB');
  });

  test('neutralizes all Excel formula injection vectors and escapes XML', () => {
    const dangerous = [
      '=CMD|\' /C calc\'!A0',
      '+SUM(A1:A5)',
      '-2+3+cmd|\' /C calc\'!A0',
      '@SUM(1+1)*cmd|\' /C calc\'!A0',
      '\t=1+1',
      '\r=HYPERLINK("https://evil.example")',
      '   =IMPORTXML("http://evil.example","//a")'
    ];
    for (const payload of dangerous) {
      const sanitized = sanitizeFormulaCell(payload);
      expect(sanitized.startsWith("'")).toBe(true);
    }

    expect(sanitizeFormulaCell('SPDU4829108')).toBe('SPDU4829108');
    expect(escapeXml('<tag attr="x&y">a\'b</tag>')).toBe(
      '&lt;tag attr=&quot;x&amp;y&quot;&gt;a&apos;b&lt;/tag&gt;'
    );
  });

  test('embeds neutralized formula payloads safely inside worksheet XML', () => {
    const bytes = buildXlsxWorkbook([
      {
        name: 'Injection_Test',
        headers: ['Payload', 'Safe'],
        rows: [
          { cells: ['=1+1', '<script>alert(1)</script>'] },
          { cells: ['+cmd', '@SUM(A1)'] }
        ]
      }
    ]);
    const files = parseZipStore(bytes);
    const sheet1 = files.get('xl/worksheets/sheet1.xml') ?? '';
    expect(sheet1).toContain('&apos;=1+1');
    expect(sheet1).toContain('&apos;+cmd');
    expect(sheet1).toContain('&apos;@SUM(A1)');
    expect(sheet1).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(sheet1).not.toContain('<script>');
    expect(sheet1).not.toContain('<f>'); // No formula tags emitted
  });

  test('generates valid 2-sheet Drayage Sandbox .xlsx reflecting live state (EN & VI + Arabic UTF-8)', () => {
    const bytes = buildDrayageSandboxXlsx({
      locale: 'vi',
      case1Decision: 'approved',
      case2Merged: true,
      case2TestedContainer: 'SPDU4829103',
      case2TestedValid: false,
      case3Confirmed: true,
      case3ConfirmedAt: '2026-12-29T08:15:42Z',
      case3AuditHash: 'SHA256:9F84C2E1B7D0A4',
      generatedAt: '2026-12-29T08:16:00Z'
    });

    const files = parseZipStore(bytes);
    expect(files.has('[Content_Types].xml')).toBe(true);
    expect(files.has('_rels/.rels')).toBe(true);
    expect(files.has('xl/workbook.xml')).toBe(true);
    expect(files.has('xl/_rels/workbook.xml.rels')).toBe(true);
    expect(files.has('xl/styles.xml')).toBe(true);
    expect(files.has('xl/worksheets/sheet1.xml')).toBe(true);
    expect(files.has('xl/worksheets/sheet2.xml')).toBe(true);

    const workbook = files.get('xl/workbook.xml') ?? '';
    expect(workbook).toContain('name="Dispatch_Reconciliation"');
    expect(workbook).toContain('name="Audit_Log_NDA_Safe"');

    const sheet1 = files.get('xl/worksheets/sheet1.xml') ?? '';
    expect(sheet1).toContain('SPDU6153429');
    expect(sheet1).toContain('SL-904817');
    expect(sheet1).toContain('SPDU4829108');
    expect(sheet1).toContain('<v>5400000</v>');
    expect(sheet1).toContain('GHDU3928411');
    expect(sheet1).toContain('شركة النور للتجارة الصناعية (تجريبي)');
    expect(sheet1).toContain('<v>4850</v>');

    const sheet2 = files.get('xl/worksheets/sheet2.xml') ?? '';
    expect(sheet2).toContain('BLOCKED INVALID (SPDU4829103)');
    expect(sheet2).toContain('26.4207° N, 50.0888° E');
    expect(sheet2).toContain('SHA256:9F84C2E1B7D0A4');
  });

  test('unmerged CASE-02A uses clean em-dash placeholder without triggering formula-escape quote', () => {
    const bytes = buildDrayageSandboxXlsx({
      locale: 'en',
      case1Decision: 'pending',
      case2Merged: false,
      case2TestedContainer: 'SPDU4829108',
      case2TestedValid: true,
      case3Confirmed: false,
      case3ConfirmedAt: null,
      case3AuditHash: null,
      generatedAt: '2026-12-29T08:16:00Z'
    });

    const files = parseZipStore(bytes);
    const sheet1 = files.get('xl/worksheets/sheet1.xml') ?? '';
    expect(sheet1).toContain('CASE-02A');
    expect(sheet1).toContain('>—</t>');
    expect(sheet1).not.toContain('&apos;-</t>');
  });
});
