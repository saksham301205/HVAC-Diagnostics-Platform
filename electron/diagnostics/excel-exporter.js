import fs from "node:fs/promises";
import path from "node:path";

import JSZip from "jszip";

const RECORDS_FILE = "records.json";
const EXCEL_FILE = "records.xlsx";

/**
 * Read records.json from sessionPath and write records.xlsx to the same folder.
 *
 * @param {string} sessionPath - Absolute path to the session folder.
 * @returns {Promise<{ ok: true, filePath: string } | { ok: false, error: string }>}
 */
export async function exportSessionToExcel(sessionPath) {
  try {
    const recordsPath = path.join(sessionPath, RECORDS_FILE);
    const excelPath = path.join(sessionPath, EXCEL_FILE);

    const rawJson = await fs.readFile(recordsPath, "utf8").catch(() => null);

    if (rawJson === null) {
      return { ok: false, error: "No session to export" };
    }

    let records;

    try {
      records = JSON.parse(rawJson);
    } catch {
      return { ok: false, error: "records.json is not valid JSON" };
    }

    if (!Array.isArray(records) || records.length === 0) {
      return { ok: false, error: "No records to export" };
    }

    const allKeys = buildColumnOrder(records);
    const workbookBuffer = await buildWorkbookBuffer(records, allKeys);

    await fs.writeFile(excelPath, workbookBuffer);
    return { ok: true, filePath: excelPath };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

/**
 * Returns a stable column order: index/raw first, then alphabetical for the rest.
 */
function buildColumnOrder(records) {
  const keySet = new Set();

  for (const record of records) {
    for (const key of Object.keys(record)) {
      keySet.add(key);
    }
  }

  const priority = ["index", "raw", "timestamp", "errorCode", "unitId", "runHours"];
  const prioritized = priority.filter((k) => keySet.has(k));
  const rest = [...keySet].filter((k) => !priority.includes(k)).sort();

  return [...prioritized, ...rest];
}

/**
 * Convert camelCase/snake_case key to a readable header label.
 */
function formatHeader(key) {
  return key
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
}

/**
 * Ensure null/undefined → empty string; objects/arrays → JSON string.
 */
function sanitizeValue(value) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return value;
}

async function buildWorkbookBuffer(records, allKeys) {
  const zip = new JSZip();
  const created = new Date().toISOString();

  zip.file("[Content_Types].xml", buildContentTypesXml());
  zip.folder("_rels").file(".rels", buildRootRelsXml());
  zip.folder("docProps").file("app.xml", buildAppXml());
  zip.folder("docProps").file("core.xml", buildCoreXml(created));

  const xl = zip.folder("xl");
  xl.file("workbook.xml", buildWorkbookXml());
  xl.file("styles.xml", buildStylesXml());
  xl.folder("_rels").file("workbook.xml.rels", buildWorkbookRelsXml());
  xl.folder("worksheets").file("sheet1.xml", buildWorksheetXml(records, allKeys));

  return zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
  });
}

function buildWorksheetXml(records, allKeys) {
  const rows = [
    allKeys.map((key) => formatHeader(key)),
    ...records.map((record) => allKeys.map((key) => sanitizeValue(record[key]))),
  ];
  const columnCount = Math.max(allKeys.length, 1);
  const rowCount = rows.length;
  const dimension = `A1:${columnName(columnCount)}${rowCount}`;
  const colsXml = allKeys
    .map((key, index) => {
      const width = Math.max(formatHeader(key).length + 4, 16);
      const column = index + 1;
      return `<col min="${column}" max="${column}" width="${width}" customWidth="1"/>`;
    })
    .join("");
  const rowsXml = rows
    .map((row, rowIndex) => {
      const rowNumber = rowIndex + 1;
      const cells = row
        .map((value, columnIndex) => renderCell(value, rowNumber, columnIndex + 1, rowNumber === 1))
        .join("");

      return `<row r="${rowNumber}">${cells}</row>`;
    })
    .join("");

  return xml([
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',
    ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
    `<dimension ref="${dimension}"/>`,
    "<sheetViews><sheetView workbookViewId=\"0\"/></sheetViews>",
    `<cols>${colsXml}</cols>`,
    `<sheetData>${rowsXml}</sheetData>`,
    `<autoFilter ref="${dimension}"/>`,
    "</worksheet>",
  ]);
}

function renderCell(value, rowNumber, columnNumber, isHeader) {
  const reference = `${columnName(columnNumber)}${rowNumber}`;
  const style = isHeader ? ' s="1"' : "";

  if (value === "") {
    return `<c r="${reference}"${style}/>`;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return `<c r="${reference}"${style}><v>${value}</v></c>`;
  }

  if (typeof value === "boolean") {
    return `<c r="${reference}" t="b"${style}><v>${value ? 1 : 0}</v></c>`;
  }

  return `<c r="${reference}" t="inlineStr"${style}><is><t>${escapeXml(String(value))}</t></is></c>`;
}

function buildContentTypesXml() {
  return xml([
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>',
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    "</Types>",
  ]);
}

function buildRootRelsXml() {
  return xml([
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>',
    '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>',
    "</Relationships>",
  ]);
}

function buildWorkbookXml() {
  return xml([
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',
    ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
    "<sheets><sheet name=\"Error Records\" sheetId=\"1\" r:id=\"rId1\"/></sheets>",
    "</workbook>",
  ]);
}

function buildWorkbookRelsXml() {
  return xml([
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>',
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
    "</Relationships>",
  ]);
}

function buildStylesXml() {
  return xml([
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>',
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9E1F2"/><bgColor indexed="64"/></patternFill></fill></fills>',
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>',
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>',
    '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="1" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs>',
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',
    "</styleSheet>",
  ]);
}

function buildAppXml() {
  return xml([
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"',
    ' xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">',
    "<Application>VRF Diagnostic Tool</Application>",
    "</Properties>",
  ]);
}

function buildCoreXml(created) {
  return xml([
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"',
    ' xmlns:dc="http://purl.org/dc/elements/1.1/"',
    ' xmlns:dcterms="http://purl.org/dc/terms/"',
    ' xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">',
    "<dc:creator>VRF Diagnostic Tool</dc:creator>",
    `<dcterms:created xsi:type="dcterms:W3CDTF">${created}</dcterms:created>`,
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${created}</dcterms:modified>`,
    "</cp:coreProperties>",
  ]);
}

function columnName(columnNumber) {
  let value = columnNumber;
  let name = "";

  while (value > 0) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }

  return name;
}

function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function xml(parts) {
  return parts.join("");
}
