/** Blocks all input while a command is verified; the spinner only fades in after 0.3 s. */
export function LockOverlay({ locked }: { locked: boolean }) {
  return locked ? (
    <div className="lock" aria-busy="true">
      <div className="spinner" />
    </div>
  ) : null;
}
