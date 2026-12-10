export function SpaceBackdrop() {
  return (
    <div className="space-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true">
      <div className="backdrop-zone backdrop-zone-primary" />
      <div className="backdrop-zone backdrop-zone-secondary" />
      <div className="backdrop-orbit backdrop-orbit-outer" />
    </div>
  );
}
