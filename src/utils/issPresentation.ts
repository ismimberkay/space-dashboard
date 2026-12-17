import type { IssPass } from "../types";

export function bestVisiblePass(passes: IssPass[]): IssPass | undefined {
  return passes
    .filter(pass => pass.hasVisibleSegment)
    .reduce<IssPass | undefined>((best, pass) => (
      !best || pass.maxElevation > best.maxElevation ? pass : best
    ), undefined);
}
