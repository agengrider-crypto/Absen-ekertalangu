import { useRef, useState } from "react";
import { ListPlus, Loader2, Trash2, Plus, Download, Upload, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { api, API, formatApiErrorDetail } from "@/lib/api";

const cell = "h-10 rounded-lg border px-2.5 text-sm outline-none focus:border-[#14633F] bg-white w-full";
const emptyRow = () => ({ name: "", gender: "", birthplace: "", dob: "", phone: "" });

function normG(value) {
  const s = String(value || "").trim().toLowerCase();
  if (["l", "laki-laki", "laki", "pria", "male", "m", "lk"].includes(s)) return "L";
  if (["p", "perempuan", "wanita", "female", "f", "pr"].includes(s)) return "P";
  return "";
}

function formatDobInput(value) {
  const digits = String(value || "").replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

function normalizePastedDate(value) {
  return String(value || "").trim().replace(/[/.]/g, "-");
}

function rowErrors(row) {
  if (!row.name.trim()) return [];
  const errors = [];
  if (row.dob.trim() && !validDob(row.dob)) errors.push("dob");
  if (row.phone.trim() && !/^(?:08|62)\d{7,13}$|^\+62\d{7,13}$/.test(row.phone.trim())) errors.push("phone");
  return errors;
}

function validDob(value) {
  const match = String(value).match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return false;
  const [, dd, mm, yyyy] = match;
  const year = Number(yyyy);
  const month = Number(mm);
  const day = Number(dd);
  if (year < 1900 || year > 2100 || month < 1 || month > 12) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export default function PesertaBulkView() {
  const [rows, setRows] = useState(() => [emptyRow(), emptyRow(), emptyRow()]);
  const [kelompok, setKelompok] = useState([]);
  const [kid, setKid] = useState("");
  const [saving, setSaving] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [importing, setImporting] = useState(false);
  const [showBirthplace, setShowBirthplace] = useState(false);
  const fileRef = useRef(null);
  const loaded = useRef(false);

  if (!loaded.current) {
    loaded.current = true;
    api.get("/admin/kelompok").then(({ data }) => setKelompok(data)).catch(() => {});
  }

  const setCell = (i, key, value) => setRows((prev) => {
    const next = [...prev];
    next[i] = { ...next[i], [key]: value };
    return next;
  });
  const addRow = () => setRows((prev) => [...prev, emptyRow()]);
  const removeRow = (i) => setRows((prev) => (
    prev.length > 3 ? prev.filter((_, idx) => idx !== i) : prev
  ));

  const handlePaste = (rowIndex) => (event) => {
    const text = event.clipboardData.getData("text");
    if (!text.includes("\n") && !text.includes("\t")) return;
    event.preventDefault();
    const lines = text.split(/\r?\n/).filter((line) => line.trim());
    const birthIndex = showBirthplace ? 2 : -1;
    const dobIndex = showBirthplace ? 3 : 2;
    const phoneIndex = showBirthplace ? 4 : 3;
    const parsed = lines.map((line) => {
      const columns = line.split("\t");
      return {
        name: (columns[0] || "").trim(),
        gender: normG(columns[1]),
        birthplace: birthIndex >= 0 ? (columns[birthIndex] || "").trim() : "",
        dob: normalizePastedDate(columns[dobIndex]),
        phone: (columns[phoneIndex] || "").trim(),
      };
    });
    setRows((prev) => {
      const next = [...prev];
      parsed.forEach((row, i) => { next[rowIndex + i] = row; });
      while (next.length < rowIndex + parsed.length) next.push(emptyRow());
      return next;
    });
  };

  const unduhTemplate = () => {
    window.open(`${API}/admin/import-template`, "_blank", "noopener");
  };

  const unduhPerluDicek = () => {
    const rowsPerluDicek = importResult?.wali?.perlu_dicek || [];
    if (rowsPerluDicek.length === 0) return;
    const csv = ["Nama anak,Alasan", ...rowsPerluDicek.map((r) => `"${(r.nama_anak || "").replace(/"/g, '""')}","${(r.alasan || "").replace(/"/g, '""')}"`)].join("\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "perlu-dicek-orang-tua.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const imporFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await api.post("/admin/users/import", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setImportResult(data);
      toast.success(`${data.count} peserta diimpor.`);
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    } finally { setImporting(false); }
  };

  const readyCount = rows.filter((row) => row.name.trim()).length;
  const invalidRows = rows.filter((row) => rowErrors(row).length > 0).length;

  const submit = async (event) => {
    event.preventDefault();
    const entries = rows
      .map((row) => ({
        name: row.name.trim(), gender: row.gender || null,
        birthplace: row.birthplace.trim() || null,
        dob: row.dob.trim() || null, phone: row.phone.trim() || null,
      }))
      .filter((row) => row.name);
    if (entries.length === 0 || invalidRows > 0) return;
    setSaving(true);
    try {
      const { data } = await api.post("/admin/users/bulk", { entries, kelompok_id: kid || null });
      toast.success(`${data.count} peserta ditambahkan.`);
      setLastResult(data);
      setRows([emptyRow(), emptyRow(), emptyRow()]);
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    } finally { setSaving(false); }
  };

  return (
    <div className="pb-28">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#14201A]">Bulk data peserta</h1>
          <p className="mt-1 text-sm text-[#5F6B63]">Tambah banyak peserta sekaligus. Hanya nama yang wajib diisi.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={unduhTemplate} data-testid="bulk-unduh-template"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">
            <Download size={15} /> Unduh template
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={importing}
            data-testid="bulk-impor-file"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#14633F] px-3 text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA] disabled:opacity-60">
            {importing ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} Impor dari Excel
          </button>
          <input ref={fileRef} type="file" accept=".xlsx,.xlsm,.csv,.txt" onChange={imporFile} className="hidden" />
        </div>
      </div>

      {lastResult && (
        <div className="mb-4 rounded-2xl border border-[#E7E3D8] bg-[#F6F4EE] p-4 text-sm text-[#0E4E31]" data-testid="bulk-result">
          <b>{lastResult.count}</b> peserta tersimpan.
          {lastResult.flagged?.length ? ` ${lastResult.flagged.length} nama kembar ditandai "perlu dilengkapi".` : ""}
          {lastResult.invalid_dates?.length ? ` ${lastResult.invalid_dates.length} tanggal tidak terbaca.` : ""}
        </div>
      )}

      {importResult && (
        <div className="mb-4 rounded-xl border border-[#E7E3D8] bg-white p-3 text-sm text-[#14201A]" data-testid="bulk-impor-hasil">
          <div className="font-semibold">
            {importResult.wali?.tertaut || 0} tertaut, {importResult.wali?.akun_baru || 0} akun baru,{" "}
            {(importResult.wali?.perlu_dicek || []).length} perlu dicek
          </div>
          {(importResult.wali?.perlu_dicek || []).length > 0 && (
            <>
              <ul className="mt-2 space-y-1 text-xs text-[#6B4500]">
                {importResult.wali.perlu_dicek.map((row, i) => (
                  <li key={i} className="inline-flex items-start gap-1">
                    <AlertTriangle size={12} className="mt-0.5 shrink-0" /> {row.nama_anak} — {row.alasan}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={unduhPerluDicek} data-testid="bulk-unduh-perlu-dicek"
                className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#6B4500] px-2.5 text-xs font-semibold text-[#6B4500] hover:bg-[#FBF1D6]">
                <Download size={13} /> Unduh daftar yang perlu dicek
              </button>
            </>
          )}
        </div>
      )}

      <form onSubmit={submit} className="rounded-2xl border border-[#E7E3D8] bg-white p-3 sm:p-4">
        <div className="hidden sm:block">
          <table className="w-full table-fixed border-separate border-spacing-y-1.5">
            <thead>
              <tr className="text-left text-xs font-semibold text-[#5F6B63]">
                <th className="w-7" />
                <th className="px-1">Nama *</th>
                <th className="w-[18%] px-1">Jenis kelamin</th>
                {showBirthplace && <th className="w-[18%] px-1">Tempat lahir</th>}
                <th className="w-[20%] px-1">Tanggal lahir</th>
                <th className="w-[18%] px-1">No HP</th>
                <th className="w-9" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const errors = rowErrors(row);
                return (
                  <tr key={i} data-testid={`bulk-row-${i}`} className="align-top">
                    <td className="pt-3 text-center text-xs font-medium text-[#5F6B63]">{i + 1}</td>
                    <td className="px-1">
                      <input data-testid={`bulk-name-${i}`} className={`${cell} ${errors.includes("name") ? "border-red-600" : "border-[#E7E3D8]"}`}
                        value={row.name} onChange={(e) => setCell(i, "name", e.target.value)} onPaste={handlePaste(i)} placeholder="Nama lengkap" />
                    </td>
                    <td className="px-1">
                      <select data-testid={`bulk-gender-${i}`} className={`${cell} border-[#E7E3D8]`} value={row.gender}
                        onChange={(e) => setCell(i, "gender", e.target.value)}>
                        <option value="">-</option><option value="L">Laki-laki</option><option value="P">Perempuan</option>
                      </select>
                    </td>
                    {showBirthplace && (
                      <td className="px-1">
                        <input className={`${cell} border-[#E7E3D8]`} value={row.birthplace}
                          onChange={(e) => setCell(i, "birthplace", e.target.value)} placeholder="Tempat lahir" />
                      </td>
                    )}
                    <td className="px-1">
                      <input data-testid={`bulk-dob-${i}`} className={`${cell} ${errors.includes("dob") ? "border-red-600" : "border-[#E7E3D8]"}`}
                        value={row.dob} onChange={(e) => setCell(i, "dob", formatDobInput(e.target.value))} placeholder="DD-MM-YYYY" inputMode="numeric" />
                      {errors.includes("dob") && <span className="mt-1 block text-[11px] leading-tight text-red-700">Tanggal lahir pakai format DD-MM-YYYY.</span>}
                    </td>
                    <td className="px-1">
                      <input className={`${cell} ${errors.includes("phone") ? "border-red-600" : "border-[#E7E3D8]"}`}
                        value={row.phone} onChange={(e) => setCell(i, "phone", e.target.value)} placeholder="08xxxx" inputMode="tel" />
                      {errors.includes("phone") && <span className="mt-1 block text-[11px] leading-tight text-red-700">No HP diawali 08 atau 62.</span>}
                    </td>
                    <td className="pt-1 text-center">
                      <button type="button" onClick={() => removeRow(i)} aria-label={`Hapus baris ${i + 1}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A32A2A] hover:bg-[#FBE5E3]">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 sm:hidden">
          {rows.map((row, i) => {
            const errors = rowErrors(row);
            return (
              <div key={i} data-testid={`bulk-row-${i}`} className="relative space-y-2 rounded-xl border border-[#E7E3D8] p-3">
                <span className="absolute right-12 top-3 text-xs font-medium text-[#5F6B63]">{i + 1}</span>
                <button type="button" onClick={() => removeRow(i)} aria-label={`Hapus baris ${i + 1}`}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg text-[#A32A2A] hover:bg-[#FBE5E3]">
                  <Trash2 size={15} />
                </button>
                <input data-testid={`bulk-name-${i}`} className={`${cell} pr-20 ${errors.includes("name") ? "border-red-600" : "border-[#E7E3D8]"}`}
                  value={row.name} onChange={(e) => setCell(i, "name", e.target.value)} onPaste={handlePaste(i)} placeholder="Nama lengkap *" />
                <div className="grid grid-cols-2 gap-2">
                  <select data-testid={`bulk-gender-${i}`} className={`${cell} border-[#E7E3D8]`} value={row.gender}
                    onChange={(e) => setCell(i, "gender", e.target.value)}>
                    <option value="">-</option><option value="L">Laki-laki</option><option value="P">Perempuan</option>
                  </select>
                  <div>
                    <input data-testid={`bulk-dob-${i}`} className={`${cell} ${errors.includes("dob") ? "border-red-600" : "border-[#E7E3D8]"}`}
                      value={row.dob} onChange={(e) => setCell(i, "dob", formatDobInput(e.target.value))} placeholder="DD-MM-YYYY" inputMode="numeric" />
                    {errors.includes("dob") && <span className="mt-1 block text-[11px] leading-tight text-red-700">Tanggal lahir pakai format DD-MM-YYYY.</span>}
                  </div>
                </div>
                {showBirthplace && (
                  <input className={`${cell} border-[#E7E3D8]`} value={row.birthplace}
                    onChange={(e) => setCell(i, "birthplace", e.target.value)} placeholder="Tempat lahir" />
                )}
                <div>
                  <input className={`${cell} ${errors.includes("phone") ? "border-red-600" : "border-[#E7E3D8]"}`}
                    value={row.phone} onChange={(e) => setCell(i, "phone", e.target.value)} placeholder="No HP" inputMode="tel" />
                  {errors.includes("phone") && <span className="mt-1 block text-[11px] leading-tight text-red-700">No HP diawali 08 atau 62.</span>}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <button type="button" data-testid="button-add-row" onClick={addRow}
              className="inline-flex h-9 items-center gap-1.5 text-sm font-semibold text-[#0E4E31] hover:underline">
              <Plus size={16} /> Tambah baris
            </button>
            <button type="button" data-testid="bulk-toggle-birthplace" onClick={() => setShowBirthplace((value) => !value)}
              className="text-sm font-semibold text-[#0E4E31] hover:underline">
              {showBirthplace ? "Sembunyikan kolom tempat lahir" : "Tambah kolom (tempat lahir)"}
            </button>
          </div>
          <span className="text-xs text-[#5F6B63]">Bisa tempel dari Excel di kolom Nama (Ctrl+V)</span>
        </div>

        <label className="mt-2 block text-xs font-semibold text-[#5F6B63]" htmlFor="bulk-kelompok">Kelompok peserta</label>
        <select id="bulk-kelompok" data-testid="bulk-kelompok" value={kid} onChange={(e) => setKid(e.target.value)}
          className="mt-1 h-10 w-full rounded-lg border border-[#E7E3D8] bg-white px-2.5 text-sm outline-none focus:border-[#14633F]">
          <option value="">- Tanpa kelompok -</option>
          {kelompok.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </form>

      <div className="mt-3 space-y-1 text-xs leading-relaxed text-[#5F6B63]">
        <p>Catatan: tanggal lahir dipakai sebagai kata sandi sementara (DDMMYYYY) saat akun diaktifkan.</p>
        <p>Impor Excel punya kolom opsional: nama &amp; HP ayah, ibu, wali. HP yang sudah terdaftar akan ditautkan; HP baru dibuatkan akun Menunggu Aktivasi.</p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#14633F] bg-[#0E4E31] px-4 py-3 text-white shadow-[0_-8px_24px_rgba(20,99,63,0.18)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="text-sm font-semibold">
            {readyCount} peserta siap disimpan
            {invalidRows > 0 && <span className="text-[#F9D58A]"> · {invalidRows} perlu diperbaiki</span>}
          </div>
          <button data-testid="button-submit-bulk" type="button" onClick={submit} disabled={saving || readyCount === 0 || invalidRows > 0}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-[#0E4E31] hover:bg-[#E3F3EA] disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? <Loader2 className="animate-spin" size={18} /> : <ListPlus size={18} />} Simpan peserta
          </button>
        </div>
      </div>
    </div>
  );
}
