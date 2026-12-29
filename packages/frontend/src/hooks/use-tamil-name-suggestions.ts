import { useEffect, useMemo, useState } from "react";
import {
  fetchTamilTransliterationSuggestions,
  tamilProductNameSuggestions,
} from "@/lib/tamil-transliteration";

export function useTamilNameSuggestions(value: string) {
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine,
  );
  const [remoteResult, setRemoteResult] = useState<{
    value: string;
    suggestions: string[];
  } | null>(null);
  const [requestState, setRequestState] = useState<{
    value: string;
    status: "idle" | "loading" | "ready" | "unavailable";
  } | null>(null);

  useEffect(() => {
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);
    updateOnlineStatus();
    return () => {
      window.removeEventListener("online", updateOnlineStatus);
      window.removeEventListener("offline", updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    if (!value.trim() || !/[a-z]/i.test(value)) {
      setRequestState({ value, status: "idle" });
      return () => controller.abort();
    }

    setRequestState({ value, status: "loading" });

    const timeout = setTimeout(() => {
      fetchTamilTransliterationSuggestions(value, controller.signal)
        .then((suggestions) => {
          setRemoteResult({ value, suggestions });
          setRequestState({ value, status: suggestions.length > 0 ? "ready" : "unavailable" });
        })
        .catch(() => {
          if (!controller.signal.aborted) setRequestState({ value, status: "unavailable" });
        });
    }, 250);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [value]);

  const offlineSuggestions = useMemo(() => tamilProductNameSuggestions(value), [value]);
  const remoteSuggestions = remoteResult?.value === value ? remoteResult.suggestions : [];
  const preferredSuggestions =
    remoteSuggestions.length > 0 ? remoteSuggestions : offlineSuggestions;
  const suggestions = Array.from(new Set(preferredSuggestions)).slice(0, 5);
  const status =
    requestState?.value === value ? requestState.status : value.trim() ? "loading" : "idle";
  return {
    suggestions,
    loading: status === "loading",
    unavailable: status === "unavailable",
    isOnline,
  };
}
