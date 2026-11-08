import { Rail } from "@/components/rail";
import { OnboardingGate } from "@/components/gate";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-ink">
      <Rail />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <OnboardingGate>{children}</OnboardingGate>
      </div>
    </div>
  );
}
