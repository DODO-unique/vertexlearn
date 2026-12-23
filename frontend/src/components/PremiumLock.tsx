export default function PremiumLock({ onClose }: { onClose: () => void }) {
  return (
    <dialog open aria-labelledby="premium-title">
      <h2 id="premium-title">Premium Study Tools</h2>
      <p>
        This is a preview of a future premium offering. It is not available in
        this release.
      </p>
      <button onClick={onClose}>Got it</button>
    </dialog>
  );
}
