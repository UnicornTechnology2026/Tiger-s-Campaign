import type { RecordRow } from "../types";
import { rewardLabel } from "./wheel";

const COLUMNS = [
  { header: "Sr.No", key: "sr", width: 9 },
  { header: "Customer Name", key: "name", width: 28 },
  { header: "Mobile Number", key: "mobile", width: 18 },
  { header: "OTP Verified", key: "otp", width: 16 },
  { header: "Reward", key: "reward", width: 26 },
  { header: "Date", key: "date", width: 16 },
  { header: "Time", key: "time", width: 14 },
  { header: "Repeat", key: "repeat", width: 12 },
] as const;

/** Stops Excel from treating text as a formula (=, +, -, @). */
const safe = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};

/** Play date or time in India time; "-" if the customer has not spun. */
const spinPart = (iso: string | null, options: Intl.DateTimeFormatOptions) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        ...options,
        timeZone: "Asia/Kolkata",
      })
    : "-";

const side = (argb: string) => ({ style: "thin" as const, color: { argb } });
const allBorders = (argb: string) => ({
  top: side(argb),
  left: side(argb),
  bottom: side(argb),
  right: side(argb),
});
const BORDER = "FF9CA3AF"; // gray border on every cell

export async function downloadRecordsXlsx(
  filename: string,
  rows: RecordRow[],
  repeats: Map<string, number>,
) {
  // Loaded only when the admin clicks Export, so it doesn't bloat the main bundle.
  const ExcelJS = (await import("exceljs")).default;

  const wb = new ExcelJS.Workbook();
  wb.creator = "Tiger's Campaign";
  wb.created = new Date();

  const ws = wb.addWorksheet("Campaign Records", {
    views: [{ state: "frozen", ySplit: 3, showGridLines: false }],
    properties: { tabColor: { argb: "FFB90D40" } },
    pageSetup: {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  const lastCol = COLUMNS.length;

  // ---- Title banner (row 1) ----
  ws.mergeCells(1, 1, 1, lastCol);
  const title = ws.getCell(1, 1);
  title.value = "Tiger's Barrel Campaign – Customer Records";
  title.font = {
    name: "Calibri",
    size: 16,
    bold: true,
    color: { argb: "FFFFFFFF" },
  };
  title.alignment = { vertical: "middle", horizontal: "center" };
  title.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1A0B2E" },
  };
  ws.getRow(1).height = 32;
  for (let c = 1; c <= lastCol; c++)
    ws.getCell(1, c).border = allBorders(BORDER);

  // ---- Subtitle (row 2) ----
  ws.mergeCells(2, 1, 2, lastCol);
  const sub = ws.getCell(2, 1);
  sub.value = `Exported on ${new Date().toLocaleString("en-IN")}  •  ${rows.length} record${rows.length === 1 ? "" : "s"}`;
  sub.font = {
    name: "Calibri",
    size: 10,
    italic: true,
    color: { argb: "FF6B7280" },
  };
  sub.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sub.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF3F4F6" },
  };
  ws.getRow(2).height = 20;
  for (let c = 1; c <= lastCol; c++)
    ws.getCell(2, c).border = allBorders(BORDER);

  // ---- Header (row 3) ----
  const header = ws.getRow(3);
  header.values = COLUMNS.map((c) => c.header);
  header.height = 26;
  header.eachCell((c) => {
    c.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFB90D40" },
    };
    c.alignment = { vertical: "middle", horizontal: "center" };
    c.border = allBorders(BORDER);
  });

  COLUMNS.forEach((c, i) => (ws.getColumn(i + 1).width = c.width));

  // ---- Empty state: no records ----
  if (rows.length === 0) {
    const emptyRow = 4; // right under the header row (row 3)
    ws.mergeCells(emptyRow, 1, emptyRow, lastCol);
    const empty = ws.getCell(emptyRow, 1);
    empty.value = "No data found";
    empty.font = {
      name: "Calibri",
      size: 13,
      bold: true,
      color: { argb: "FFB90D40" },
    };
    empty.alignment = { vertical: "middle", horizontal: "center" };
    empty.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFFF5F7" },
    };
    ws.getRow(emptyRow).height = 40;
    for (let c = 1; c <= lastCol; c++)
      ws.getCell(emptyRow, c).border = allBorders(BORDER);
  }

  // ---- Data rows ----
  rows.forEach((r, idx) => {
    const row = ws.addRow([
      idx + 1,
      safe(r.full_name),
      safe(r.mobile),
      r.otp_verified ? "Yes" : "No",
      rewardLabel(r.reward),
      spinPart(r.spin_at, { day: "2-digit", month: "short", year: "numeric" }),
      spinPart(r.spin_at, { hour: "2-digit", minute: "2-digit", hour12: true }),
      (repeats.get(r.mobile) ?? 0) > 1 ? "Yes" : "No",
    ]);
    row.height = 22;

    row.eachCell({ includeEmpty: true }, (c, col) => {
      const left = col === 2 || col === 5;
      c.font = { name: "Calibri", size: 11, color: { argb: "FF111827" } };
      c.alignment = {
        vertical: "middle",
        horizontal: left ? "left" : "center",
        indent: left ? 1 : 0,
      };
      c.border = allBorders(BORDER);
      if (idx % 2 === 1) {
        c.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFFF5F7" },
        };
      }
    });

    // Mobile as text, keeps leading zeros / +91
    row.getCell(3).numFmt = "@";

    // Colour-code OTP status
    const otp = row.getCell(4);
    const ok = r.otp_verified;
    otp.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: ok ? "FF15803D" : "FFB91C1C" },
    };
    otp.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: ok ? "FFDCFCE7" : "FFFEE2E2" },
    };
    // Colour-code Repeat status
    const rep = row.getCell(6);
    const isRepeat = (repeats.get(r.mobile) ?? 0) > 1;
    rep.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: isRepeat ? "FFBE123C" : "FF475569" },
    };
    rep.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: isRepeat ? "FFFFE4E6" : "FFF1F5F9" },
    };
  });

  // ---- Interactive: filter dropdowns + sorting on the header row ----
  ws.autoFilter = {
    from: { row: 3, column: 1 },
    to: { row: 3, column: lastCol },
  };

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
