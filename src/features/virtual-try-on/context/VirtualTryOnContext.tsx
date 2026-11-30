"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  TryOnGeneratedResult,
  TryOnProductTarget,
} from "@/features/virtual-try-on/types";

export const TRYON_PHOTO_STORAGE_KEY = "virtualfit_tryon_photo_v1";
export const TRYON_UI_STORAGE_KEY = "virtualfit_tryon_ui_v1";

interface VirtualTryOnContextValue {
  originalPhotoDataUrl: string | null;
  generatedResult: TryOnGeneratedResult | null;
  activeProduct: TryOnProductTarget | null;
  pendingProduct: TryOnProductTarget | null;
  isExpanded: boolean;
  isGenerating: boolean;
  error: string | null;
  storageWarning: string | null;
  isHydrated: boolean;
  expandWidget: () => void;
  minimizeWidget: () => void;
  setCustomerPhoto: (dataUrl: string) => void;
  requestTryOn: (product: TryOnProductTarget) => Promise<void>;
  retryTryOn: () => Promise<void>;
  resetResult: () => void;
  clearSession: () => void;
}

const VirtualTryOnContext = createContext<VirtualTryOnContextValue | null>(
  null,
);

function readSessionPhoto(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.sessionStorage.getItem(TRYON_PHOTO_STORAGE_KEY);
    return val && val.startsWith("data:image/") ? val : null;
  } catch {
    return null;
  }
}

function readSessionUiState(): { isExpanded: boolean } {
  if (typeof window === "undefined") return { isExpanded: false };
  try {
    const raw = window.sessionStorage.getItem(TRYON_UI_STORAGE_KEY);
    if (!raw) return { isExpanded: false };
    const parsed = JSON.parse(raw) as { isExpanded?: unknown };
    return { isExpanded: Boolean(parsed.isExpanded) };
  } catch {
    return { isExpanded: false };
  }
}

export function VirtualTryOnProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [originalPhotoDataUrl, setOriginalPhotoDataUrl] = useState<
    string | null
  >(null);
  const [generatedResult, setGeneratedResult] =
    useState<TryOnGeneratedResult | null>(null);
  const [activeProduct, setActiveProduct] = useState<TryOnProductTarget | null>(
    null,
  );
  const [pendingProduct, setPendingProduct] =
    useState<TryOnProductTarget | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  const isGeneratingRef = useRef(false);
  const originalPhotoRef = useRef<string | null>(null);

  useEffect(() => {
    originalPhotoRef.current = originalPhotoDataUrl;
  }, [originalPhotoDataUrl]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedPhoto = readSessionPhoto();
      const savedUi = readSessionUiState();
      setOriginalPhotoDataUrl((prev) => prev ?? savedPhoto);
      if (savedPhoto) {
        originalPhotoRef.current = savedPhoto;
      }
      setIsExpanded((prev) => prev || savedUi.isExpanded);
      setIsHydrated(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isHydrated || typeof window === "undefined") return;
    try {
      if (isExpanded) {
        window.sessionStorage.setItem(
          TRYON_UI_STORAGE_KEY,
          JSON.stringify({ isExpanded: true }),
        );
      } else {
        window.sessionStorage.removeItem(TRYON_UI_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors for UI preference
    }
  }, [isExpanded, isHydrated]);

  const executeTryOn = useCallback(
    async (photoDataUrl: string, product: TryOnProductTarget) => {
      if (isGeneratingRef.current) return;

      isGeneratingRef.current = true;
      setIsGenerating(true);
      setActiveProduct(product);
      setPendingProduct(null);
      setIsExpanded(true);
      setError(null);

      try {
        const response = await fetch("/api/try-on", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productSlug: product.slug,
            // Always send the unmodified original customer photo
            customerImageDataUrl: photoDataUrl,
          }),
        });

        const payload = (await response.json().catch(() => null)) as {
          data?: TryOnGeneratedResult;
          error?: { message?: string };
        } | null;

        if (!response.ok || !payload?.data) {
          setError(
            payload?.error?.message ??
              "Could not generate your virtual try-on preview.",
          );
          return;
        }

        setGeneratedResult(payload.data);
      } catch {
        setError(
          "Network error while contacting Virtual Try-On. Please try again.",
        );
      } finally {
        isGeneratingRef.current = false;
        setIsGenerating(false);
      }
    },
    [],
  );

  const setCustomerPhoto = useCallback(
    (dataUrl: string) => {
      setStorageWarning(null);
      setError(null);
      setGeneratedResult(null);
      setOriginalPhotoDataUrl(dataUrl);
      originalPhotoRef.current = dataUrl;

      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.setItem(TRYON_PHOTO_STORAGE_KEY, dataUrl);
        } catch {
          setStorageWarning(
            "Photo kept in memory for this view (browser session storage quota exceeded).",
          );
        }
      }

      if (pendingProduct) {
        void executeTryOn(dataUrl, pendingProduct);
      }
    },
    [executeTryOn, pendingProduct],
  );

  const requestTryOn = useCallback(
    async (product: TryOnProductTarget) => {
      if (isGeneratingRef.current) return;

      setIsExpanded(true);
      setActiveProduct(product);
      setError(null);

      const currentPhoto = originalPhotoRef.current;
      if (!currentPhoto) {
        setPendingProduct(product);
        return;
      }

      await executeTryOn(currentPhoto, product);
    },
    [executeTryOn],
  );

  const retryTryOn = useCallback(async () => {
    if (!activeProduct || !originalPhotoRef.current) return;
    await executeTryOn(originalPhotoRef.current, activeProduct);
  }, [activeProduct, executeTryOn]);

  const resetResult = useCallback(() => {
    setGeneratedResult(null);
    setError(null);
  }, []);

  const clearSession = useCallback(() => {
    setOriginalPhotoDataUrl(null);
    originalPhotoRef.current = null;
    setGeneratedResult(null);
    setActiveProduct(null);
    setPendingProduct(null);
    setError(null);
    setStorageWarning(null);
    setIsExpanded(false);

    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(TRYON_PHOTO_STORAGE_KEY);
        window.sessionStorage.removeItem(TRYON_UI_STORAGE_KEY);
      } catch {
        // Ignore storage errors on clear
      }
    }
  }, []);

  const expandWidget = useCallback(() => setIsExpanded(true), []);
  const minimizeWidget = useCallback(() => setIsExpanded(false), []);

  const value = useMemo<VirtualTryOnContextValue>(
    () => ({
      originalPhotoDataUrl,
      generatedResult,
      activeProduct,
      pendingProduct,
      isExpanded,
      isGenerating,
      error,
      storageWarning,
      isHydrated,
      expandWidget,
      minimizeWidget,
      setCustomerPhoto,
      requestTryOn,
      retryTryOn,
      resetResult,
      clearSession,
    }),
    [
      originalPhotoDataUrl,
      generatedResult,
      activeProduct,
      pendingProduct,
      isExpanded,
      isGenerating,
      error,
      storageWarning,
      isHydrated,
      expandWidget,
      minimizeWidget,
      setCustomerPhoto,
      requestTryOn,
      retryTryOn,
      resetResult,
      clearSession,
    ],
  );

  return (
    <VirtualTryOnContext.Provider value={value}>
      {children}
    </VirtualTryOnContext.Provider>
  );
}

export function useVirtualTryOn(): VirtualTryOnContextValue {
  const ctx = useContext(VirtualTryOnContext);
  if (!ctx) {
    throw new Error(
      "useVirtualTryOn must be used within a VirtualTryOnProvider",
    );
  }
  return ctx;
}
