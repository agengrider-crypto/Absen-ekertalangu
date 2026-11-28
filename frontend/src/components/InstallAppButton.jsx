// Ikon "Pasang aplikasi" di header HP (semua peran).
// Hanya tampil bila aplikasi belum terpasang dan browser mendukung.
import { useEffect, useState } from "react";
import { Download, Share, Plus, X } from "lucide-react";
import Modal from "@/components/Modal";

const KUNCI_GELEMBUNG = "ekertalangu.pasangGelembungDilihat";

function bacaGelembung() {
  try { return localStorage.getItem(KUNCI_GELEMBUNG) === "1"; } catch { return false; }
}

function tandaiGelembung() {
  try { localStorage.setItem(KUNCI_GELEMBUNG, "1"); } catch { /* abaikan */ }
}

/** True bila aplikasi sedang berjalan sebagai aplikasi terpasang. */
function sudahTerpasang() {
  try {
    if (window.matchMedia("(display-mode: standalone)").matches) return true;
    if (window.matchMedia("(display-mode: fullscreen)").matches) return true;
    if (window.navigator.standalone === true) return true;
  } catch { /* abaikan */ }
  return false;
}

function perangkat() {
  const ua = navigator.userAgent || "";
  const iPhone = /iPhone|iPad|iPod/i.test(ua);
  const safari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return { iPhone, safari };
}

export default function InstallAppButton() {
  const [prompt, setPrompt] = useState(null);
  const [terpasang, setTerpasang] = useState(() => sudahTerpasang());
  const [panduan, setPanduan] = useState(false);
  const [gelembung, setGelembung] = useState(() => !bacaGelembung());
  const { iPhone, safari } = perangkat();

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setPrompt(e);
    };
    const onInstalled = () => { setTerpasang(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // iPhone: hanya Safari yang bisa memasang. Browser lain → ikon disembunyikan.
  if (iPhone && !safari) return null;
  if (terpasang) return null;

  const tutupGelembung = () => {
    setGelembung(false);
    tandaiGelembung();
  };

  const ketuk = async () => {
    if (gelembung) tutupGelembung();
    if (prompt) {
      try {
        prompt.prompt();
        const hasil = await prompt.userChoice;
        if (hasil?.outcome === "accepted") setTerpasang(true);
      } catch { /* abaikan */ }
      setPrompt(null);
      return;
    }
    setPanduan(true);
  };

  return (
    <>
      <div className="relative lg:hidden">
        <button
          type="button"
          data-testid="pasang-aplikasi"
          onClick={ketuk}
          aria-label="Pasang aplikasi di HP"
          title="Pasang aplikasi di HP"
          className="h-9 w-9 flex items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#E3F3EA] hover:text-[#0E4E31] transition-colors"
        >
          <Download size={18} />
        </button>
        {gelembung && (
          <div
            className="absolute right-0 top-full z-40 mt-1 w-52 rounded-xl border border-[#E7E3D8] bg-white p-2.5 shadow-lg"
            data-testid="pasang-gelembung"
          >
            <button
              type="button"
              onClick={tutupGelembung}
              aria-label="Tutup"
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-md text-[#5F6B63] hover:bg-[#F0EEE6]"
            >
              <X size={13} />
            </button>
            <p className="pr-5 text-[11px] leading-snug text-[#14201A]">
              Pasang aplikasi ini di HP Anda
            </p>
          </div>
        )}
      </div>

      {panduan && (
        <Modal
          onClose={() => setPanduan(false)}
          title="Pasang aplikasi di HP"
          testid="pasang-panduan"
          maxWidth={480}
          footer={
            <button
              type="button"
              onClick={() => setPanduan(false)}
              className="h-11 w-full rounded-xl bg-[#14633F] text-sm font-semibold text-white hover:bg-[#0E4E31]"
            >
              Mengerti
            </button>
          }
        >
          {iPhone ? (
            <ol className="space-y-3 text-sm text-[#14201A]">
              {[
                { icon: Share, teks: "Ketuk tombol Bagikan di bawah layar Safari." },
                { icon: Plus, teks: "Pilih “Tambah ke Layar Utama”." },
                { icon: Download, teks: "Ketuk “Tambah” di kanan atas." },
              ].map((l, i) => {
                const Icon = l.icon;
                return (
                  <li key={i} className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E3F3EA] text-[#0E4E31]">
                      <Icon size={16} />
                    </span>
                    <span className="pt-1">
                      <b className="mr-1">{i + 1}.</b>{l.teks}
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="space-y-2 text-sm text-[#14201A]">
              <p>Buka menu browser (titik tiga di kanan atas), lalu pilih:</p>
              <ul className="list-disc space-y-1 pl-5 text-[#5F6B63]">
                <li>“Pasang aplikasi”, atau</li>
                <li>“Tambahkan ke layar utama”.</li>
              </ul>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
