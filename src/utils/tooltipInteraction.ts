export function shouldOpenTooltipOnClick(pointerType: string, detail: number): boolean {
  return pointerType === "touch" || pointerType === "pen" || detail === 0;
}
