import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { accommodationApi, type AccommodationListing } from "../api/accommodationApi";
import { apiError } from "../api/axios";
import { siteApi } from "../api/siteApi";
import { useAuth } from "../hooks/useAuth";

interface SiteValue {
  listings: AccommodationListing[];
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  savedIds: Set<number>;
  toggleSave: (id: number) => Promise<void>;
  toast: string;
  notify: (message: string) => void;
}

const SiteContext = createContext<SiteValue | null>(null);
const CACHE_KEY = "safestay_listings_cache";

export function SiteProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [listings, setListings] = useState<AccommodationListing[]>(() => {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "[]") as AccommodationListing[]; } catch { return []; }
  });
  const [loading, setLoading] = useState(listings.length === 0);
  const [error, setError] = useState("");
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [toast, setToast] = useState("");

  const reload = useCallback(async () => {
    try {
      const items = await accommodationApi.publicListings();
      setListings(items);
      setError("");
      localStorage.setItem(CACHE_KEY, JSON.stringify(items));
    } catch (failure) {
      setError(apiError(failure));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    const onVisible = () => { if (document.visibilityState === "visible") void reload(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  useEffect(() => {
    if (user?.role.slug !== "student") { setSavedIds(new Set()); return; }
    siteApi.saved().then((items) => setSavedIds(new Set(items.map((item) => item.id)))).catch(() => undefined);
  }, [user]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? "" : current)), 2600);
  }, []);

  const toggleSave = useCallback(async (id: number) => {
    if (!user) {
      navigate("/login", { state: { from: location.pathname, note: "Log in to save places" } });
      return;
    }
    if (user.role.slug !== "student") { notify("Saving places is for student accounts"); return; }
    const saved = savedIds.has(id);
    setSavedIds((current) => {
      const next = new Set(current);
      if (saved) next.delete(id); else next.add(id);
      return next;
    });
    try {
      if (saved) await siteApi.unsave(id); else await siteApi.save(id);
      notify(saved ? "Removed from saved" : "Saved");
    } catch (failure) {
      setSavedIds((current) => {
        const next = new Set(current);
        if (saved) next.add(id); else next.delete(id);
        return next;
      });
      notify(apiError(failure));
    }
  }, [user, savedIds, navigate, location.pathname, notify]);

  const value = useMemo(() => ({ listings, loading, error, reload, savedIds, toggleSave, toast, notify }), [listings, loading, error, reload, savedIds, toggleSave, toast, notify]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const value = useContext(SiteContext);
  if (!value) throw new Error("useSite must be used inside SiteProvider.");
  return value;
}
