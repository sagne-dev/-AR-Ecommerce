import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  FavoritesProvider,
  useFavorites,
} from "@/features/favorites/context/FavoritesContext";

beforeEach(() => {
  window.localStorage.clear();
});

describe("FavoritesProvider and useFavorites", () => {
  it("toggles, removes, and clears favorite product IDs", async () => {
    const { result } = renderHook(() => useFavorites(), {
      wrapper: FavoritesProvider,
    });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });

    expect(result.current.favoriteCount).toBe(0);

    act(() => {
      result.current.toggleFavorite("prod-solene-blazer");
    });

    expect(result.current.favoriteCount).toBe(1);
    expect(result.current.isFavorite("prod-solene-blazer")).toBe(true);

    act(() => {
      result.current.toggleFavorite("prod-cargo-jacket");
    });
    expect(result.current.favoriteCount).toBe(2);

    act(() => {
      result.current.toggleFavorite("prod-solene-blazer");
    });
    expect(result.current.favoriteCount).toBe(1);
    expect(result.current.isFavorite("prod-solene-blazer")).toBe(false);

    act(() => {
      result.current.clearFavorites();
    });
    expect(result.current.favoriteCount).toBe(0);
  });
});
