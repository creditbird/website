/**
 * Zero-Dependency Pure TypeScript OOXML (.xlsx) Generator.
 *
 * Security properties:
 * - Zero npm/third-party runtime dependencies (no SheetJS/xlsx CVE exposure).
 * - Proper XML 1.0 escaping & control-character stripping.
 * - Excel Formula Injection guard (neutralizes leading =, +, -, @, \t, \r).
 * - Valid ZIP STORE archive with IEEE 802.3 CRC-32 and UTF-8 filename/content support.
 */

export type CellValue = string | number | boolean | null | undefined;

export type RowStyleKind = 'default' | 'header' | 'ok' | 'warn' | 'alert';

export interface SheetRow {
  cells: CellValue[];
  style?: RowStyleKind;
}

export interface SheetSpec {
  name: string;
  headers: string[];
  rows: SheetRow[];
  colWidths?: number[];
}

export type Case1Decision = 'pending' | 'approved' | 'retake';

export interface SandboxExportState {
  locale: 'en' | 'vi';
  case1Decision: Case1Decision;
  case2Merged: boolean;
  case2TestedContainer: string;
  case2TestedValid: boolean;
  case3Confirmed: boolean;
  case3ConfirmedAt: string | null;
  case3AuditHash: string | null;
  generatedAt?: string;
}

// ============================================================================
// Security: Formula Injection Defense & XML 1.0 Escaping
// ============================================================================

const DANGEROUS_FORMULA_PREFIX = /^[=+\-@\t\r]/;
const LEADING_WS_FORMULA_PREFIX = /^[\s\u00A0]+[=+\-@]/;

/**
 * Neutralizes spreadsheet formula injection (CWE-1236 / CSV & Excel injection)
 * by prefixing a single quote when a string cell begins with =, +, -, @, tab,
 * carriage return, or whitespace followed by a formula trigger.
 */
export function sanitizeFormulaCell(value: string): string {
  const cleaned = stripIllegalXmlChars(value);
  if (
    DANGEROUS_FORMULA_PREFIX.test(cleaned) ||
    LEADING_WS_FORMULA_PREFIX.test(cleaned)
  ) {
    return `'${cleaned}`;
  }
  return cleaned;
}

export function stripIllegalXmlChars(value: string): string {
  // Remove XML 1.0 disallowed control chars except \t (0x09), \n (0x0A), \r (0x0D)
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

export function escapeXml(value: string): string {
  return stripIllegalXmlChars(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeSheetName(name: string): string {
  // Excel sheet names max 31 chars, cannot contain : \ / ? * [ ]
  const cleaned = stripIllegalXmlChars(name)
    .replace(/[:\\/?*[\]]/g, '_')
    .trim()
    .slice(0, 31);
  return cleaned || 'Sheet1';
}

// ============================================================================
// Column Letters & OOXML Worksheet Generation
// ============================================================================

export function columnIndexToLetter(index: number): string {
  let col = index + 1;
  let result = '';
  while (col > 0) {
    const rem = (col - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    col = Math.floor((col - 1) / 26);
  }
  return result;
}

/**
 * Style indices matching xl/styles.xml below:
 * 0 = Default cell (clean border, wrap text)
 * 1 = Header row (Cobalt #16295C fill, white bold)
 * 2 = OK / Verified (Soft emerald fill #ECFDF5, dark green text #065F46)
 * 3 = Needs Review / Warning (Soft amber fill #FFFBEB, dark amber text #92400E)
 * 4 = Alert / Retake / Invalid (Soft rose fill #FFF1F2, dark rose text #9F1239)
 * 5 = Numeric default (#,##0)
 * 6 = Numeric OK (#,##0 with emerald fill)
 * 7 = Numeric Warn (#,##0 with amber fill)
 * 8 = Numeric Alert (#,##0 with rose fill)
 */
function styleIndexFor(kind: RowStyleKind, isNumber: boolean): number {
  if (kind === 'header') return 1;
  if (isNumber) {
    if (kind === 'ok') return 6;
    if (kind === 'warn') return 7;
    if (kind === 'alert') return 8;
    return 5;
  }
  if (kind === 'ok') return 2;
  if (kind === 'warn') return 3;
  if (kind === 'alert') return 4;
  return 0;
}

function buildCellXml(ref: string, value: CellValue, rowStyle: RowStyleKind): string {
  if (value === null || value === undefined || value === '') {
    const s = styleIndexFor(rowStyle, false);
    return `<c r="${ref}" t="inlineStr" s="${s}"><is><t></t></is></c>`;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const s = styleIndexFor(rowStyle, true);
    return `<c r="${ref}" s="${s}"><v>${value}</v></c>`;
  }

  if (typeof value === 'boolean') {
    const s = styleIndexFor(rowStyle, false);
    return `<c r="${ref}" t="inlineStr" s="${s}"><is><t>${value ? 'TRUE' : 'FALSE'}</t></is></c>`;
  }

  const safeText = escapeXml(sanitizeFormulaCell(String(value)));
  const s = styleIndexFor(rowStyle, false);
  return `<c r="${ref}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${safeText}</t></is></c>`;
}

function buildWorksheetXml(sheet: SheetSpec, tabSelected: boolean): string {
  const colCount = Math.max(
    sheet.headers.length,
    ...sheet.rows.map((r) => r.cells.length),
    1
  );
  const lastCol = columnIndexToLetter(colCount - 1);
  const totalRows = sheet.rows.length + 1;
  const dimensionRef = `A1:${lastCol}${totalRows}`;

  const colsXml = Array.from({ length: colCount }, (_, i) => {
    const w = sheet.colWidths?.[i] ?? 20;
    return `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`;
  }).join('');

  const headerCells = sheet.headers
    .map((h, idx) => buildCellXml(`${columnIndexToLetter(idx)}1`, h, 'header'))
    .join('');

  const dataRows = sheet.rows
    .map((row, rowIdx) => {
      const excelRowNum = rowIdx + 2;
      const kind: RowStyleKind = row.style ?? 'default';
      const cellsXml = row.cells
        .map((val, colIdx) =>
          buildCellXml(`${columnIndexToLetter(colIdx)}${excelRowNum}`, val, kind)
        )
        .join('');
      return `<row r="${excelRowNum}" ht="22" customHeight="1">${cellsXml}</row>`;
    })
    .join('');

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<dimension ref="${dimensionRef}"/>` +
    `<sheetViews>` +
    `<sheetView${tabSelected ? ' tabSelected="1"' : ''} workbookViewId="0">` +
    `<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>` +
    `</sheetView>` +
    `</sheetViews>` +
    `<sheetFormatPr defaultRowHeight="20"/>` +
    `<cols>${colsXml}</cols>` +
    `<sheetData>` +
    `<row r="1" ht="26" customHeight="1">${headerCells}</row>` +
    dataRows +
    `</sheetData>` +
    `<autoFilter ref="${dimensionRef}"/>` +
    `</worksheet>`
  );
}

function buildStylesXml(): string {
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<fonts count="5">` +
    `<font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>` +
    `<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>` +
    `<font><b/><sz val="10"/><color rgb="FF065F46"/><name val="Calibri"/></font>` +
    `<font><b/><sz val="10"/><color rgb="FF92400E"/><name val="Calibri"/></font>` +
    `<font><b/><sz val="10"/><color rgb="FF9F1239"/><name val="Calibri"/></font>` +
    `</fonts>` +
    `<fills count="6">` +
    `<fill><patternFill patternType="none"/></fill>` +
    `<fill><patternFill patternType="gray125"/></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FF16295C"/><bgColor indexed="64"/></patternFill></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FFECFDF5"/><bgColor indexed="64"/></patternFill></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FFFFFBEB"/><bgColor indexed="64"/></patternFill></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FFFFF1F2"/><bgColor indexed="64"/></patternFill></fill>` +
    `</fills>` +
    `<borders count="2">` +
    `<border><left/><right/><top/><bottom/><diagonal/></border>` +
    `<border>` +
    `<left style="thin"><color rgb="FFCBD5E1"/></left>` +
    `<right style="thin"><color rgb="FFCBD5E1"/></right>` +
    `<top style="thin"><color rgb="FFCBD5E1"/></top>` +
    `<bottom style="thin"><color rgb="FFCBD5E1"/></bottom>` +
    `<diagonal/>` +
    `</border>` +
    `</borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="9">` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="left" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="4" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>` +
    `<xf numFmtId="3" fontId="2" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>` +
    `<xf numFmtId="3" fontId="3" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>` +
    `<xf numFmtId="3" fontId="4" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>` +
    `</cellXfs>` +
    `</styleSheet>`
  );
}

// ============================================================================
// Pure TypeScript ZIP STORE Archiver + IEEE 802.3 CRC-32
// ============================================================================

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  path: string;
  data: Uint8Array;
}

function encodeDosDateTime(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, Math.min(2107, date.getUTCFullYear()));
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();
  const seconds = Math.floor(date.getUTCSeconds() / 2);

  const dosTime = ((hours & 0x1f) << 11) | ((minutes & 0x3f) << 5) | (seconds & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | ((month & 0x0f) << 5) | (day & 0x1f);
  return { dosTime, dosDate };
}

export function createZipStore(entries: ZipEntry[], timestamp = new Date()): Uint8Array {
  const encoder = new TextEncoder();
  const { dosTime, dosDate } = encodeDosDateTime(timestamp);

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path);
    const data = entry.data;
    const checksum = crc32(data);
    const size = data.length;

    // Local File Header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed to extract (2.0)
    lv.setUint16(6, 0x0800, true); // General purpose bit flag: UTF-8 encoding
    lv.setUint16(8, 0, true); // Compression method: 0 (STORE)
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, size, true); // Compressed size
    lv.setUint32(22, size, true); // Uncompressed size
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central file header signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Method: STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // Extra length
    cv.setUint16(32, 0, true); // File comment length
    cv.setUint16(34, 0, true); // Disk number start
    cv.setUint16(36, 0, true); // Internal attributes
    cv.setUint32(38, 0, true); // External attributes
    cv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralDirOffset = offset;
  let centralDirSize = 0;
  for (const part of centralParts) {
    centralDirSize += part.length;
  }

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // EOCD signature
  ev.setUint16(4, 0, true); // Disk number
  ev.setUint16(6, 0, true); // Start disk
  ev.setUint16(8, entries.length, true); // Entries on disk
  ev.setUint16(10, entries.length, true); // Total entries
  ev.setUint32(12, centralDirSize, true);
  ev.setUint32(16, centralDirOffset, true);
  ev.setUint16(20, 0, true); // Comment length

  const totalLength = centralDirOffset + centralDirSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let cursor = 0;

  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);

  return output;
}

// ============================================================================
// Workbook Builder (Multi-Sheet OOXML .xlsx)
// ============================================================================

export function buildXlsxWorkbook(sheets: SheetSpec[], timestamp = new Date()): Uint8Array {
  if (sheets.length === 0) {
    throw new Error('Workbook requires at least one sheet');
  }

  const encoder = new TextEncoder();
  const normalizedSheets = sheets.map((s) => ({
    ...s,
    name: sanitizeSheetName(s.name)
  }));

  const sheetOverrides = normalizedSheets
    .map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('');

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
    sheetOverrides +
    `</Types>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`;

  const workbookSheetsXml = normalizedSheets
    .map(
      (s, idx) =>
        `<sheet name="${escapeXml(s.name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
    )
    .join('');

  const workbookXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets>${workbookSheetsXml}</sheets>` +
    `</workbook>`;

  const workbookRelsEntries = normalizedSheets
    .map(
      (_, idx) =>
        `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
    )
    .join('');
  const stylesRelId = normalizedSheets.length + 1;

  const workbookRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    workbookRelsEntries +
    `<Relationship Id="rId${stylesRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    `</Relationships>`;

  const entries: ZipEntry[] = [
    { path: '[Content_Types].xml', data: encoder.encode(contentTypesXml) },
    { path: '_rels/.rels', data: encoder.encode(rootRelsXml) },
    { path: 'xl/workbook.xml', data: encoder.encode(workbookXml) },
    { path: 'xl/_rels/workbook.xml.rels', data: encoder.encode(workbookRelsXml) },
    { path: 'xl/styles.xml', data: encoder.encode(buildStylesXml()) }
  ];

  normalizedSheets.forEach((sheet, idx) => {
    entries.push({
      path: `xl/worksheets/sheet${idx + 1}.xml`,
      data: encoder.encode(buildWorksheetXml(sheet, idx === 0))
    });
  });

  return createZipStore(entries, timestamp);
}

// ============================================================================
// Drayage Sandbox Specific Workbook Generator (2 Sheets, 100% Synthetic)
// ============================================================================

export function buildDrayageSandboxSheets(state: SandboxExportState): SheetSpec[] {
  const isVi = state.locale === 'vi';
  const generatedAt = state.generatedAt ?? new Date().toISOString();

  // Case 1 derived status
  const c1Seal =
    state.case1Decision === 'approved' ? 'SL-904817' : 'SL-90481[?]';
  const c1Status =
    state.case1Decision === 'approved'
      ? isVi
        ? 'Đã duyệt & chốt SL-904817'
        : 'Approved & Locked (SL-904817)'
      : state.case1Decision === 'retake'
        ? isVi
          ? 'Đã nhắc tài xế chụp lại ảnh Seal'
          : 'Driver Retake Requested'
        : isVi
          ? 'Cần duyệt (Seal mờ 61.0% — không tự bịa số)'
          : 'Needs Review (Blurry Seal 61.0% — Zero Hallucination)';
  const c1Style: RowStyleKind =
    state.case1Decision === 'approved'
      ? 'ok'
      : state.case1Decision === 'retake'
        ? 'alert'
        : 'warn';

  // Case 2 derived rows
  const c2Route = isVi
    ? 'Cát Lái → KCN VSIP 1'
    : 'Port Terminal A → Industrial Park 1';
  const c2Company = isVi
    ? 'Saigon Port Demo Logistics (NDA Safe)'
    : 'Meridian Port Demo Drayage (NDA Safe)';

  const c2Rows: SheetRow[] = state.case2Merged
    ? [
        {
          style: 'ok',
          cells: [
            'CASE-02',
            c2Company,
            'BK-DEMO-2612-881',
            'SPDU4829108',
            'VALID (2252 mod 11 = 8)',
            'SL-849201',
            c2Route,
            '3/3 Docs (Day 1 + Day 4 + Day 7)',
            isVi ? 5400000 : 216,
            isVi ? 'VND' : 'USD',
            isVi
              ? 'Đã ghép 3 chứng từ về 1 dòng chuyến'
              : 'Merged 3 Split Docs into 1 Trip Row',
            isVi
              ? 'Day 1 Nâng hạ (450k) + Day 4 EIR + Day 7 THC (4,950k)'
              : 'Day 1 Lift Slip ($18) + Day 4 EIR + Day 7 THC Invoice ($198)'
          ]
        }
      ]
    : [
        {
          style: 'warn',
          cells: [
            'CASE-02A',
            c2Company,
            'BK-DEMO-2612-881',
            'SPDU4829108',
            'VALID (2252 mod 11 = 8)',
            '—',
            c2Route,
            'Day 1 · Handwritten Lift Slip',
            isVi ? 450000 : 18,
            isVi ? 'VND' : 'USD',
            isVi ? 'Chưa ghép (1/3 chứng từ rời)' : 'Unmerged Split Doc (1/3)',
            isVi
              ? 'Phiếu chi viết tay nâng hạ bãi (Ngày 1)'
              : 'Handwritten yard lift-on/off slip (Day 1)'
          ]
        },
        {
          style: 'warn',
          cells: [
            'CASE-02B',
            c2Company,
            'BK-DEMO-2612-881',
            'SPDU4829108',
            'VALID (2252 mod 11 = 8)',
            'SL-849201',
            c2Route,
            'Day 4 · Empty Return EIR',
            0,
            isVi ? 'VND' : 'USD',
            isVi ? 'Chưa ghép (2/3 chứng từ rời)' : 'Unmerged Split Doc (2/3)',
            isVi ? 'EIR hạ vỏ (Ngày 4)' : 'Empty container drop-off EIR (Day 4)'
          ]
        },
        {
          style: 'warn',
          cells: [
            'CASE-02C',
            c2Company,
            'BK-DEMO-2612-881',
            'SPDU4829108',
            'VALID (2252 mod 11 = 8)',
            'SL-849201',
            c2Route,
            'Day 7 · Port THC e-Invoice',
            isVi ? 4950000 : 198,
            isVi ? 'VND' : 'USD',
            isVi ? 'Chưa ghép (3/3 chứng từ rời)' : 'Unmerged Split Doc (3/3)',
            isVi
              ? 'Hóa đơn điện tử THC/cảng (Ngày 7)'
              : 'Port THC electronic invoice (Day 7)'
          ]
        }
      ];

  // Case 3 derived status
  const c3Status = state.case3Confirmed
    ? isVi
      ? 'Đã xác nhận — Sẵn sàng xuất hóa đơn (4,850 SAR)'
      : 'Confirmed — Ready to Invoice (4,850 SAR)'
    : isVi
      ? 'Đã đọc POD AR/EN (Mộc 96.4% · Ký 94.8%) — Chờ chủ hàng bấm WhatsApp'
      : 'Bilingual POD Parsed (Stamp 96.4% · Sig 94.8%) — Awaiting WhatsApp Tap';
  const c3Style: RowStyleKind = state.case3Confirmed ? 'ok' : 'warn';

  const dispatchSheet: SheetSpec = {
    name: 'Dispatch_Reconciliation',
    headers: [
      'Scenario_ID',
      'Company_Demo_NDA_Safe',
      'Booking_or_DN',
      'Container_ISO6346',
      'ISO6346_Check',
      'Seal_Number',
      'Route_or_Consignee',
      'Document_Bundle',
      'Amount',
      'Currency',
      'Reconciliation_Status',
      'Audit_Notes'
    ],
    colWidths: [14, 34, 20, 18, 24, 15, 36, 30, 14, 10, 42, 46],
    rows: [
      {
        style: c1Style,
        cells: [
          'CASE-01',
          c2Company,
          'BK-DEMO-2612-882',
          'SPDU6153429',
          'VALID (3276 mod 11 = 9)',
          c1Seal,
          isVi
            ? 'Biển số 51C-002.45 · Cổng cảng (Demo)'
            : 'Truck 51C-002.45 · Port Gate (Demo)',
          'EIR + Backlit Seal Photo',
          0,
          isVi ? 'VND' : 'USD',
          c1Status,
          isVi
            ? 'Container 98.4% | Booking 97.1% | Biển số 95.2% | Seal OCR 61.0% vs Booking SL-904812'
            : 'Container 98.4% | Booking 97.1% | Plate 95.2% | Seal OCR 61.0% vs Booking SL-904812'
        ]
      },
      ...c2Rows,
      {
        style: c3Style,
        cells: [
          'CASE-03',
          'Gulf Horizon Demo Transport — Dammam',
          'DN-DM-2026-4108',
          'GHDU3928411',
          'VALID (3389 mod 11 = 1)',
          'GCC-POD-AR-EN',
          'Al-Noor Industrial Trading (Demo) / شركة النور للتجارة الصناعية (تجريبي)',
          '24 Pallets · 18,400 kg · Bilingual POD',
          4850,
          'SAR',
          c3Status,
          state.case3Confirmed
            ? `WhatsApp 1-Tap Confirmed by Faisal Al-Qahtani (Demo) | GPS 26.4207° N, 50.0888° E | ${state.case3ConfirmedAt ?? generatedAt} | ${state.case3AuditHash ?? 'SHA256:DEMO'}`
            : 'Stamp (ختم الشركة) 96.4% ✓ | Wet Signature (توقيع المستلم) 94.8% ✓ | Pending Consignee Tap'
        ]
      }
    ]
  };

  const auditSheet: SheetSpec = {
    name: 'Audit_Log_NDA_Safe',
    headers: [
      'Timestamp_UTC',
      'Scenario',
      'Action_or_Rule',
      'Actor_Synthetic',
      'Verification_Result',
      'Evidence_or_Hash'
    ],
    colWidths: [24, 14, 34, 30, 34, 46],
    rows: [
      {
        style: 'ok',
        cells: [
          generatedAt,
          'SANDBOX',
          'NDA_SAFE_WATERMARK_CHECK',
          'CreditBird Client-Side Exporter',
          'PASS · 100% Synthetic Data',
          '$0 server storage · Zero-dep OOXML · Formula-Injection Guard ON'
        ]
      },
      {
        style: c1Style,
        cells: [
          generatedAt,
          'CASE-01',
          'BLURRY_SEAL_ZERO_HALLUCINATION_GUARD',
          state.case1Decision === 'pending'
            ? 'OCR Guardrail Engine'
            : 'Dispatcher (Demo)',
          c1Status,
          'Container SPDU6153429 (98.4%) | Seal SL-90481[?] (61.0%) | Booking SL-904812'
        ]
      },
      {
        style: state.case2TestedValid ? 'ok' : 'alert',
        cells: [
          generatedAt,
          'CASE-02',
          'ISO_6346_LIVE_VALIDATOR_CHECK',
          'ISO 6346 Pure-TS Engine',
          state.case2TestedValid
            ? `VALID (${state.case2TestedContainer})`
            : `BLOCKED INVALID (${state.case2TestedContainer})`,
          state.case2Merged
            ? 'Multi-day merge active: Day 1 + Day 4 + Day 7 -> 1 trip row (3/3)'
            : 'Split docs pending 1-tap merge (3 rows)'
        ]
      },
      {
        style: c3Style,
        cells: [
          state.case3ConfirmedAt ?? generatedAt,
          'CASE-03',
          'GCC_BILINGUAL_POD_WHATSAPP_CONFIRM',
          state.case3Confirmed
            ? 'Faisal Al-Qahtani (Demo Consignee)'
            : 'POD Vision Parser (AR/EN)',
          c3Status,
          state.case3Confirmed
            ? `GPS 26.4207° N, 50.0888° E | Hash ${state.case3AuditHash ?? 'SHA256:DEMO'}`
            : 'Stamp 96.4% (ختم الشركة) + Signature 94.8% (توقيع المستلم)'
        ]
      }
    ]
  };

  return [dispatchSheet, auditSheet];
}

export function buildDrayageSandboxXlsx(state: SandboxExportState): Uint8Array {
  const sheets = buildDrayageSandboxSheets(state);
  const ts = state.generatedAt ? new Date(state.generatedAt) : new Date();
  return buildXlsxWorkbook(sheets, Number.isNaN(ts.getTime()) ? new Date() : ts);
}

export const SANDBOX_XLSX_FILENAME = 'CreditBird_Drayage_Sandbox_Demo_NDA_Safe.xlsx';

export function downloadDrayageSandboxXlsx(
  state: SandboxExportState,
  filename = SANDBOX_XLSX_FILENAME
): number {
  const bytes = buildDrayageSandboxXlsx(state);
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return bytes.byteLength;
  }

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  return bytes.byteLength;
}
