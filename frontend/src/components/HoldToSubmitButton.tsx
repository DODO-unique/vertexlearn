import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

export default function HoldToSubmitButton({
  actionLabel,
  busy = false,
  busyLabel,
  onHold,
  onHoldStart,
}: {
  actionLabel: string;
  busy?: boolean;
  busyLabel: string;
  onHold: () => void;
  onHoldStart?: () => boolean;
}) {
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelHold() {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
  }

  function startHold() {
    if (busy || holding) return;
    if (onHoldStart && !onHoldStart()) return;

    setHolding(true);
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      setHolding(false);
      onHold();
    }, 2000);
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button === 0) startHold();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      startHold();
    }
  }

  function onKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === " " || event.key === "Enter") cancelHold();
  }

  useEffect(
    () => () => {
      if (holdTimer.current) clearTimeout(holdTimer.current);
    },
    [],
  );

  const accessibleAction = actionLabel.toLowerCase().replace(/^hold to /, "");

  return (
    <button
      type="button"
      className={`button button-primary hold-submit${holding || busy ? " is-holding" : ""}`}
      onPointerDown={onPointerDown}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={cancelHold}
      disabled={busy}
      aria-label={`Hold for 2 seconds to ${accessibleAction}`}
    >
      <span className="hold-submit-progress" aria-hidden="true" />
      <span className="hold-submit-label" aria-live="polite">
        {busy ? busyLabel : holding ? "Keep holding…" : actionLabel}
      </span>
    </button>
  );
}
