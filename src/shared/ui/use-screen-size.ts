import { useWindowDimensions } from "react-native";

/**
 * Phone size classes, for layouts that adapt to the screen:
 * - `small`: narrow or short phones (iPhone SE, compact Android, < 360 wide or < 700 tall),
 * - `medium`: most phones (iPhone 15 / 16, Pixel),
 * - `large`: big phones (Pro Max, Plus, large Android, ≥ 414 wide).
 * Chronos is phone-only: there is no tablet or desktop layout.
 */
export type ScreenSize = "small" | "medium" | "large";

export function useScreenSize(): { size: ScreenSize; width: number; height: number } {
  const { width, height } = useWindowDimensions();
  const size: ScreenSize = width < 360 || height < 700 ? "small" : width >= 414 ? "large" : "medium";
  return { size, width, height };
}

/** Picks the value for the current size class. */
export function bySize<T>(size: ScreenSize, values: Record<ScreenSize, T>): T {
  return values[size];
}
