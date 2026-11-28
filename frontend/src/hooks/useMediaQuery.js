// Hook breakpoint: true bila lebar layar >= breakpoint (default lg = 1024px).
// Dipakai agar kerangka HP dan kerangka layar lebar tidak dirender bersamaan
// (menghindari dua salinan halaman di DOM dan permintaan API ganda).
import { useEffect, useState } from "react";

export default function useMediaQuery(query = "(min-width: 1024px)") {
  const [cocok, setCocok] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const onChange = (e) => setCocok(e.matches);
    // Cadangan: sebagian browser/webview tidak mengirim event `change` pada
    // matchMedia saat jendela diubah ukurannya.
    const onResize = () => setCocok(mq.matches);
    setCocok(mq.matches);
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);
    window.addEventListener("resize", onResize);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
      window.removeEventListener("resize", onResize);
    };
  }, [query]);

  return cocok;
}
