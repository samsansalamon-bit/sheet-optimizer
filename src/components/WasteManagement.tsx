import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Leaf, Recycle, Factory, Lightbulb, TreePine, Droplets, Wind } from "lucide-react";

interface WasteManagementProps {
  wastePercentage: number;
  sheetCount: number;
  sheetWidth: number;
  sheetHeight: number;
}

const getSuggestions = (wastePercentage: number, sheetCount: number) => {
  const suggestions = [];

  // Core recycling suggestion
  suggestions.push({
    icon: Recycle,
    title: "Metal Recycling",
    description: "Collect all metal scraps and send to certified recycling facilities. Metal can be recycled infinitely without losing quality, reducing mining demands and CO₂ emissions.",
    impact: "Saves 95% energy compared to new metal production",
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10"
  });

  if (wastePercentage > 20) {
    suggestions.push({
      icon: Lightbulb,
      title: "Optimize Part Arrangement",
      description: "Consider rotating parts or using a different sheet size to reduce waste. Even small optimizations can significantly reduce material consumption over time.",
      impact: `Current waste: ${wastePercentage.toFixed(1)}% - optimization recommended`,
      color: "text-amber-500",
      bgColor: "bg-amber-500/10"
    });
  }

  suggestions.push({
    icon: Factory,
    title: "Industrial Upcycling",
    description: "Partner with local manufacturers who can use metal scraps for smaller components, art installations, or construction reinforcements.",
    impact: "Creates circular economy, supports local businesses",
    color: "text-blue-500",
    bgColor: "bg-blue-500/10"
  });

  if (sheetCount > 2) {
    suggestions.push({
      icon: TreePine,
      title: "Carbon Offset Program",
      description: "For large production runs, consider participating in carbon offset programs. Each tonne of recycled steel saves 1.5 tonnes of CO₂ emissions.",
      impact: `${sheetCount} sheets = significant environmental footprint`,
      color: "text-green-600",
      bgColor: "bg-green-600/10"
    });
  }

  suggestions.push({
    icon: Droplets,
    title: "Water Conservation",
    description: "Proper metal recycling saves up to 40% of water used in mining operations. Ensure scraps are kept clean and dry for optimal recycling.",
    impact: "Protects water resources and reduces contamination",
    color: "text-cyan-500",
    bgColor: "bg-cyan-500/10"
  });

  suggestions.push({
    icon: Wind,
    title: "Reduce Air Pollution",
    description: "Recycling metals produces 86% less air pollution than primary production. Avoid burning or improper disposal of metal waste.",
    impact: "Cleaner air, healthier communities",
    color: "text-violet-500",
    bgColor: "bg-violet-500/10"
  });

  return suggestions;
};

export const WasteManagement = ({ wastePercentage, sheetCount, sheetWidth, sheetHeight }: WasteManagementProps) => {
  const suggestions = getSuggestions(wastePercentage, sheetCount);
  const wasteArea = (wastePercentage / 100) * sheetWidth * sheetHeight * sheetCount;
  const wasteAreaM2 = wasteArea / 1000000; // Convert mm² to m²

  return (
    <Card className="border border-border bg-card p-6 mt-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
          <Leaf className="h-6 w-6 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">Waste Management & Sustainability</h3>
          <p className="text-sm text-muted-foreground">
            Eco-friendly suggestions for {wasteAreaM2.toFixed(3)} m² of material waste
          </p>
        </div>
        <Badge variant="secondary" className="ml-auto bg-emerald-500/20 text-emerald-600 border-emerald-500/30">
          {wastePercentage.toFixed(1)}% Waste
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {suggestions.map((suggestion, index) => {
          const Icon = suggestion.icon;
          return (
            <div
              key={index}
              className={`${suggestion.bgColor} rounded-xl p-4 border border-border/50 hover:border-border transition-colors`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg bg-background/80 ${suggestion.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-foreground text-sm mb-1">{suggestion.title}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed mb-2">
                    {suggestion.description}
                  </p>
                  <Badge variant="outline" className="text-[10px] font-medium">
                    {suggestion.impact}
                  </Badge>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 p-4 bg-muted/30 rounded-xl border border-border/50">
        <div className="flex items-center gap-2 mb-2">
          <Recycle className="h-4 w-4 text-emerald-500" />
          <span className="text-sm font-semibold text-foreground">Environmental Impact Summary</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          By properly recycling {wasteAreaM2.toFixed(3)} m² of metal waste from this production run, you can help save 
          approximately <span className="text-emerald-500 font-medium">{(wasteAreaM2 * 2.5).toFixed(1)} kg of CO₂</span> emissions, 
          conserve <span className="text-cyan-500 font-medium">{(wasteAreaM2 * 50).toFixed(0)} liters of water</span>, and 
          prevent <span className="text-amber-500 font-medium">{(wasteAreaM2 * 1.2).toFixed(1)} kg of mining waste</span> from 
          contaminating natural ecosystems. Every small action contributes to a sustainable future.
        </p>
      </div>
    </Card>
  );
};
