import { BarChart3 } from "lucide-react";

export default function ModulePerformancePage() {
  return (
    <div className="module-performance">
      <h2>Performance</h2>
      <p className="coming-soon">
        <BarChart3 size={20} strokeWidth={2} aria-hidden="true" /> Coming soon.
      </p>
    </div>
  );
}
