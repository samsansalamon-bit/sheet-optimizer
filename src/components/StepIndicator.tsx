import { Check, Upload, Settings, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepIndicatorProps {
  currentStep: number;
  steps: { number: number; title: string }[];
  onStepClick?: (step: number) => void;
  canNavigateToStep?: (step: number) => boolean;
}

const stepIcons = [Upload, Settings, LayoutGrid];
const stepColors = [
  { bg: "from-violet-500 to-purple-600", glow: "shadow-violet-500/50" },
  { bg: "from-cyan-500 to-blue-600", glow: "shadow-cyan-500/50" },
  { bg: "from-emerald-500 to-teal-600", glow: "shadow-emerald-500/50" },
];

export const StepIndicator = ({ currentStep, steps, onStepClick, canNavigateToStep }: StepIndicatorProps) => {
  return (
    <div className="w-full py-8">
      <div className="flex items-center justify-between max-w-2xl mx-auto">
        {steps.map((step, index) => {
          const Icon = stepIcons[index] || Upload;
          const colors = stepColors[index] || stepColors[0];
          const isCompleted = currentStep > step.number;
          const isCurrent = currentStep === step.number;
          const isActive = isCompleted || isCurrent;
          const canClick = onStepClick && (canNavigateToStep ? canNavigateToStep(step.number) : true);

          return (
            <div key={step.number} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <button
                  onClick={() => canClick && onStepClick?.(step.number)}
                  disabled={!canClick}
                  className={cn(
                    "w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 relative",
                    isActive
                      ? `bg-gradient-to-br ${colors.bg} shadow-lg ${colors.glow}`
                      : "bg-muted/50 border-2 border-dashed border-muted-foreground/30",
                    isCurrent && "scale-110",
                    canClick && !isCurrent && "hover:scale-105 cursor-pointer",
                    !canClick && "cursor-not-allowed"
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-7 w-7 text-white drop-shadow-md" />
                  ) : (
                    <Icon
                      className={cn(
                        "h-6 w-6 transition-colors duration-300",
                        isActive ? "text-white drop-shadow-md" : "text-muted-foreground/50"
                      )}
                    />
                  )}
                  {isCurrent && (
                    <div className={cn(
                      "absolute inset-0 rounded-2xl bg-gradient-to-br opacity-50 blur-xl -z-10",
                      colors.bg
                    )} />
                  )}
                </button>
                <span
                  className={cn(
                    "mt-3 text-sm font-semibold tracking-wide transition-all duration-300",
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground/60"
                  )}
                >
                  {step.title}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div className="flex-1 mx-4 h-1 rounded-full overflow-hidden bg-muted/30">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-700 ease-out",
                      isCompleted
                        ? `bg-gradient-to-r ${colors.bg} w-full`
                        : "w-0"
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
