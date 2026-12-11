import { api } from "@/lib/api";

export async function importPesertaFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post("/admin/users/import", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}
