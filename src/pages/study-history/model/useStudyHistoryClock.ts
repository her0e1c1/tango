import { useEffect, useState } from "react";

export function useStudyHistoryClock(uid: string, search: string) {
  const [selection, setSelection] = useState({ uid, search });
  const [today, setToday] = useState(() => new Date());
  if (selection.uid !== uid || selection.search !== search) {
    setSelection({ uid, search });
    setToday(new Date());
  }
  useEffect(() => {
    const midnight = new Date(today);
    midnight.setHours(24, 0, 0, 0);
    const timer = setTimeout(() => setToday(new Date()), Math.max(0, midnight.getTime() - Date.now()));
    return () => clearTimeout(timer);
  }, [today]);
  // The midnight timer may not run while the device sleeps, so a return to the Page reads the date again.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") setToday(new Date());
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return { today, setToday };
}
