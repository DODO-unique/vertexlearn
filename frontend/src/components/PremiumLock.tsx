import { Lock } from "lucide-react";

type PremiumLockProps = {
  onClose: () => void;
  title?: string;
  message?: string;
};

export default function PremiumLock({
  onClose,
  title = "Premium Study Tools",
  message = "This is a preview of a future premium offering. It is not available in this release.",
}: PremiumLockProps) {
  return (
    <dialog
      open
      aria-labelledby="premium-title"
      className="premium-lock"
      onClick={(event) => event.stopPropagation()}
    >
      <h2 id="premium-title" className="premium-lock-title">
        <Lock size={18} strokeWidth={2} aria-hidden="true" /> {title}
      </h2>
      <p>{message}</p>
      <button type="button" onClick={onClose}>
        Got it
      </button>
    </dialog>
  );
}
