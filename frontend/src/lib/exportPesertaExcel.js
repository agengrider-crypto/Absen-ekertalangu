import ExcelJS from "exceljs";
import { statusBadge } from "@/pages/admin/adminUtils";

const GREEN = "0F6E56";
const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const COLUMNS = [
  { key: "name", header: "Nama", value: (user) => user.name || "" },
  { key: "username", header: "Nama pengguna", value: (user) => user.username || "" },
  { key: "phone", header: "No HP", value: (user) => user.phone == null ? "" : String(user.phone) },
  { key: "kelompok_id", header: "Kelompok", value: (user, groups) => groups.get(user.kelompok_id) || user.kelompok_id || "" },
  { key: "status", header: "Status akun", value: (user) => statusBadge(user.status, user.needs_completion).label },
];

function monthName(date) {
  return MONTHS[date.getMonth()];
}

function excelColumn(index) {
  let number = index;
  let result = "";
  while (number > 0) {
    const remainder = (number - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    number = Math.floor((number - 1) / 26);
  }
  return result;
}

export async function exportPesertaExcel({ rows, users, groups, tabName }) {
  const now = new Date();
  const columns = [
    { key: "number", header: "No", value: (_user, _groups, index) => index + 1 },
    ...COLUMNS.filter(({ key }) => (users || []).some((user) => Object.prototype.hasOwnProperty.call(user, key))),
  ];
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Peserta");
  const lastColumn = columns.length;
  const lastColumnName = excelColumn(lastColumn);
  const groupNames = new Map((groups || []).map((group) => [group.id, group.name]));
  const month = monthName(now);
  const period = `${month} ${now.getFullYear()}`;
  const exportedDate = `${now.getDate()} ${month} ${now.getFullYear()}`;

  sheet.mergeCells(`A1:${lastColumnName}1`);
  sheet.mergeCells(`A2:${lastColumnName}2`);
  sheet.getCell("A1").value = "Data peserta Kertalangu";
  sheet.getCell("A1").font = { name: "Arial", size: 18, bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${GREEN}` } };
  sheet.getCell("A1").alignment = { vertical: "middle" };
  sheet.getRow(1).height = 32;

  const tabLabel = tabName && tabName !== "Semua" ? ` (${tabName})` : "";
  sheet.getCell("A2").value = `Periode: ${period} · Diekspor ${exportedDate} · ${rows.length} peserta${tabLabel}`;
  sheet.getCell("A2").font = { name: "Arial", size: 10, color: { argb: "FF5F6B63" } };
  sheet.getCell("A2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0EEE6" } };
  sheet.getCell("A2").alignment = { vertical: "middle" };
  sheet.getRow(2).height = 22;
  sheet.getRow(3).height = 9;

  const headerRow = sheet.getRow(4);
  columns.forEach((column, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.value = column.header;
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${GREEN}` } };
    cell.alignment = { vertical: "middle" };
    cell.border = {
      top: { style: "thin", color: { argb: "FFD1D5DB" } },
      bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
      left: { style: "thin", color: { argb: "FFD1D5DB" } },
      right: { style: "thin", color: { argb: "FFD1D5DB" } },
    };
  });
  headerRow.height = 24;

  rows.forEach((user, rowIndex) => {
    const row = sheet.getRow(rowIndex + 5);
    columns.forEach((column, columnIndex) => {
      const cell = row.getCell(columnIndex + 1);
      cell.value = column.value(user, groupNames, rowIndex + 1);
      cell.font = { name: "Arial", size: 10, color: { argb: "FF14201A" } };
      cell.alignment = { vertical: "middle" };
      cell.border = {
        top: { style: "thin", color: { argb: "FFD1D5DB" } },
        bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
        left: { style: "thin", color: { argb: "FFD1D5DB" } },
        right: { style: "thin", color: { argb: "FFD1D5DB" } },
      };
      if (rowIndex % 2 === 0) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF4FAF6" } };
      }
      if (column.key === "phone") cell.numFmt = "@";
    });
    row.height = 20;
  });

  columns.forEach((column, index) => {
    const longest = Math.max(
      column.header.length,
      ...rows.map((user, rowIndex) => String(column.value(user, groupNames, rowIndex + 1)).length),
    );
    sheet.getColumn(index + 1).width = Math.min(Math.max(longest + 2, column.key === "number" ? 6 : 12), 48);
  });
  sheet.views = [{ state: "frozen", ySplit: 4, topLeftCell: "A5", activeCell: "A5" }];
  sheet.autoFilter = { from: "A4", to: `${lastColumnName}4` };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `Data-peserta-kertalangu-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
