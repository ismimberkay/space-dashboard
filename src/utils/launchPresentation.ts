import { findNextLaunch } from "../api/launches";
import type { LaunchItem } from "../types";

export function getLaunchListFocus(
  allLaunches: LaunchItem[],
  filteredLaunches: LaunchItem[],
  now: number,
  filtersActive: boolean
): {
  overallNext: LaunchItem | undefined;
  filteredNext: LaunchItem | undefined;
  overallLabel: string;
  filteredLabel: string;
} {
  const overallNext = findNextLaunch(allLaunches, now);
  const filteredNext = findNextLaunch(filteredLaunches, now);
  const hasDifferentFilteredNext = filtersActive && filteredNext?.id !== overallNext?.id;
  return {
    overallNext,
    filteredNext,
    overallLabel: hasDifferentFilteredNext ? "Genel sıradaki" : "Sıradaki",
    filteredLabel: hasDifferentFilteredNext ? "Filtrede sıradaki" : "Sıradaki"
  };
}
