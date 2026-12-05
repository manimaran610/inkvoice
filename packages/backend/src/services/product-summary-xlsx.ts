import { buildZip } from "../utils/zip";
import type { DailyProductSummary } from "./report.service";

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const SPREADSHEET_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function columnName(index: number): string {
  let value = index + 1;
  let name = "";
  while (value > 0) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }
  return name;
}

function textCell(ref: string, value: string, style: number): string {
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

function numberCell(ref: string, value: number, style: number): string {
  return `<c r="${ref}" s="${style}"><v>${Number.isFinite(value) ? value : 0}</v></c>`;
}

function blankCell(ref: string, style: number): string {
  return `<c r="${ref}" s="${style}"/>`;
}

function formulaCell(ref: string, formula: string, value: number, style: number): string {
  return `<c r="${ref}" s="${style}"><f>${formula}</f><v>${Number.isFinite(value) ? value : 0}</v></c>`;
}

function row(index: number, cells: string[], height?: number): string {
  const customHeight = height ? ` ht="${height}" customHeight="1"` : "";
  return `<row r="${index}"${customHeight}>${cells.join("")}</row>`;
}

function makeSheet(summary: DailyProductSummary): string {
  const firstCustomerColumn = 2;
  const totalColumn = firstCustomerColumn + summary.customers.length;
  const totalRow = summary.rows.length + 3;
  const lastColumn = columnName(totalColumn);
  const bodyRows: string[] = [
    row(
      1,
      [
        textCell(
          "B1",
          `DATE:${summary.date.slice(8, 10)}/${summary.date.slice(5, 7)}/${summary.date.slice(0, 4)}`,
          1,
        ),
      ],
      20,
    ),
  ];

  const headers = [
    textCell("A2", "S.NO", 2),
    textCell("B2", "NAME OF VEG", 2),
    ...summary.customers.map((customer, index) =>
      textCell(`${columnName(firstCustomerColumn + index)}2`, customer.first_name.toUpperCase(), 2),
    ),
    textCell(`${lastColumn}2`, "TOTAL", 2),
  ];
  bodyRows.push(row(2, headers, 24));

  const lastProductRow = summary.rows.length + 2;
  for (const [index, product] of summary.rows.entries()) {
    const excelRow = index + 3;
    const cells = [
      numberCell(`A${excelRow}`, index + 1, 3),
      textCell(`B${excelRow}`, product.product_name.toUpperCase(), 3),
      ...product.quantities.map((quantity, customerIndex) => {
        const ref = `${columnName(firstCustomerColumn + customerIndex)}${excelRow}`;
        return quantity === 0 ? blankCell(ref, 4) : numberCell(ref, quantity, 4);
      }),
    ];

    if (summary.customers.length > 0) {
      const start = columnName(firstCustomerColumn);
      const end = columnName(totalColumn - 1);
      cells.push(
        formulaCell(
          `${lastColumn}${excelRow}`,
          `SUM(${start}${excelRow}:${end}${excelRow})`,
          product.total_quantity,
          5,
        ),
      );
    } else {
      cells.push(numberCell(`${lastColumn}${excelRow}`, product.total_quantity, 5));
    }
    bodyRows.push(row(excelRow, cells));
  }

  const totals = [
    blankCell(`A${totalRow}`, 6),
    textCell(`B${totalRow}`, "TOTAL", 6),
    ...summary.customer_totals.map((quantity, index) => {
      const column = columnName(firstCustomerColumn + index);
      return summary.rows.length > 0
        ? formulaCell(
            `${column}${totalRow}`,
            `SUM(${column}3:${column}${lastProductRow})`,
            quantity,
            5,
          )
        : numberCell(`${column}${totalRow}`, quantity, 5);
    }),
    summary.rows.length > 0
      ? formulaCell(
          `${lastColumn}${totalRow}`,
          `SUM(${lastColumn}3:${lastColumn}${lastProductRow})`,
          summary.total_quantity,
          5,
        )
      : numberCell(`${lastColumn}${totalRow}`, summary.total_quantity, 5),
  ];
  bodyRows.push(row(totalRow, totals, 22));

  const columns = [
    `<col min="1" max="1" width="7" customWidth="1"/>`,
    `<col min="2" max="2" width="28" customWidth="1"/>`,
    ...summary.customers.map((_, index) => {
      const column = firstCustomerColumn + index + 1;
      return `<col min="${column}" max="${column}" width="14" customWidth="1"/>`;
    }),
    `<col min="${totalColumn + 1}" max="${totalColumn + 1}" width="14" customWidth="1"/>`,
  ].join("");

  return `${XML_HEADER}<worksheet xmlns="${SPREADSHEET_NS}"><dimension ref="A1:${lastColumn}${totalRow}"/><sheetViews><sheetView showGridLines="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${columns}</cols><sheetData>${bodyRows.join("")}</sheetData><pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0" paperSize="9"/></worksheet>`;
}

const stylesXml = `${XML_HEADER}<styleSheet xmlns="${SPREADSHEET_NS}"><fonts count="2"><font><sz val="10"/><color theme="1"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="10"/><color theme="1"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5E7EB"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF9CA3AF"/></left><right style="thin"><color rgb="FF9CA3AF"/></right><top style="thin"><color rgb="FF9CA3AF"/></top><bottom style="thin"><color rgb="FF9CA3AF"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

export function buildProductSummaryXlsx(summary: DailyProductSummary): Uint8Array {
  const workbookXml = `${XML_HEADER}<workbook xmlns="${SPREADSHEET_NS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets><sheet name="ORDER LIST" sheetId="1" r:id="rId1"/></sheets><calcPr calcMode="auto" fullCalcOnLoad="1" forceFullCalc="1"/></workbook>`;

  return buildZip([
    {
      name: "[Content_Types].xml",
      data: `${XML_HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      data: `${XML_HEADER}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    { name: "xl/workbook.xml", data: workbookXml },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: `${XML_HEADER}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    { name: "xl/worksheets/sheet1.xml", data: makeSheet(summary) },
    { name: "xl/styles.xml", data: stylesXml },
  ]);
}
