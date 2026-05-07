import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BarChart3, Layers, CheckCircle2, Download, ChevronLeft, ChevronRight } from "lucide-react";
import { NestingData } from "@/pages/Index";
import { SheetVisualization } from "./SheetVisualization";
import { WasteManagement } from "./WasteManagement";
import { exportNestingToDxf } from "@/lib/dxfExporter";
import { toast } from "sonner";
import { useState } from "react";

interface NestingResultsProps {
  data: NestingData | null;
}

export const NestingResults = ({ data }: NestingResultsProps) => {
  const [currentSheetIndex, setCurrentSheetIndex] = useState(0);

  const handleExportDxf = () => {
    if (!data) return;
    try {
      exportNestingToDxf(data);
      toast.success("DXF file exported successfully! Ready for laser cutting.");
    } catch (error) {
      console.error("Error exporting DXF:", error);
      toast.error("Failed to export DXF file");
    }
  };

  const handlePreviousSheet = () => {
    setCurrentSheetIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextSheet = () => {
    if (!data) return;
    setCurrentSheetIndex((prev) => Math.min(data.sheets.length - 1, prev + 1));
  };

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Export Button */}
      <div className="flex justify-end">
        <Button onClick={handleExportDxf} className="gap-2" size="lg">
          <Download className="h-5 w-5" />
          Export DXF for Laser Cut
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Layers className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Total Sheets</p>
              <p className="text-2xl font-bold text-foreground">{data.sheets.length}</p>
            </div>
          </div>
        </Card>

        <Card className="border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Total Parts</p>
              <p className="text-2xl font-bold text-foreground">{data.totalParts}</p>
            </div>
          </div>
        </Card>

        <Card className="border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-success/10 flex items-center justify-center">
              <BarChart3 className="h-5 w-5 text-success" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground font-medium">Material Usage</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold text-success">
                  {data.overallEfficiency.toFixed(1)}%
                </p>
                <p className="text-sm text-muted-foreground">
                  used
                </p>
              </div>
              <p className="text-xs text-destructive font-medium mt-1">
                {(100 - data.overallEfficiency).toFixed(1)}% waste
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Sheet Navigation */}
      <Card className="border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            Nesting Layout
          </h3>
          <Badge variant="secondary" className="text-base px-4 py-1">
            Sheet {currentSheetIndex + 1} of {data.sheets.length}
          </Badge>
        </div>

        {/* Sheet Navigation Controls */}
        <div className="flex items-center justify-between mb-6 gap-4">
          <Button
            onClick={handlePreviousSheet}
            disabled={currentSheetIndex === 0}
            variant="outline"
            size="lg"
            className="gap-2"
          >
            <ChevronLeft className="h-5 w-5" />
            Previous
          </Button>

          <div className="flex items-center gap-2 overflow-x-auto">
            {data.sheets.map((sheet, index) => (
              <Button
                key={sheet.id}
                onClick={() => setCurrentSheetIndex(index)}
                variant={currentSheetIndex === index ? "default" : "outline"}
                size="sm"
                className="min-w-[80px] gap-1"
              >
                <span className="font-semibold">{sheet.id}</span>
                <Badge 
                  variant="secondary" 
                  className={currentSheetIndex === index ? "bg-primary-foreground/20" : "bg-success/20"}
                >
                  {data.efficiency[index].toFixed(0)}%
                </Badge>
              </Button>
            ))}
          </div>

          <Button
            onClick={handleNextSheet}
            disabled={currentSheetIndex === data.sheets.length - 1}
            variant="outline"
            size="lg"
            className="gap-2"
          >
            Next
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        {/* Current Sheet Details */}
        {data.sheets[currentSheetIndex] && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Parts Placed</p>
                <p className="font-semibold text-foreground">{data.partsPerSheet[currentSheetIndex]}</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Sheet Size</p>
                <p className="font-semibold text-foreground">{data.sheets[currentSheetIndex].width.toFixed(0)}mm × {data.sheets[currentSheetIndex].height.toFixed(0)}mm</p>
              </div>
              <div className="bg-success/10 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Material Used</p>
                <p className="font-semibold text-success">{data.efficiency[currentSheetIndex].toFixed(1)}%</p>
              </div>
              <div className="bg-destructive/10 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Waste</p>
                <p className="font-semibold text-destructive">{(100 - data.efficiency[currentSheetIndex]).toFixed(1)}%</p>
              </div>
            </div>
            
            {/* File Legend */}
            {data.sheets[currentSheetIndex].parts.some(p => p.fileName) && (
              <div className="bg-muted/30 rounded-lg p-3">
                <p className="text-xs font-medium text-muted-foreground mb-2">File Legend:</p>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set(data.sheets[currentSheetIndex].parts.map(p => ({ index: p.fileIndex || 0, name: p.fileName || 'Unknown' })))).map((file) => {
                    const colors = [
                      { bg: 'bg-blue-500', border: 'border-blue-600' },
                      { bg: 'bg-green-500', border: 'border-green-600' },
                      { bg: 'bg-amber-500', border: 'border-amber-600' },
                      { bg: 'bg-red-500', border: 'border-red-600' },
                      { bg: 'bg-purple-500', border: 'border-purple-600' },
                      { bg: 'bg-pink-500', border: 'border-pink-600' },
                      { bg: 'bg-teal-500', border: 'border-teal-600' },
                      { bg: 'bg-orange-500', border: 'border-orange-600' },
                      { bg: 'bg-lime-500', border: 'border-lime-600' },
                      { bg: 'bg-sky-500', border: 'border-sky-600' },
                    ];
                    const color = colors[file.index % colors.length];
                    return (
                      <div key={file.index} className="flex items-center gap-2 text-xs">
                        <div className={`w-4 h-4 rounded ${color.bg} border ${color.border}`}></div>
                        <span className="text-foreground">F{file.index + 1}: {file.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            <SheetVisualization sheet={data.sheets[currentSheetIndex]} />
          </div>
        )}
      </Card>

      {/* Waste Management Section */}
      <WasteManagement
        wastePercentage={100 - data.overallEfficiency}
        sheetCount={data.sheets.length}
        sheetWidth={data.sheets[0]?.width || 0}
        sheetHeight={data.sheets[0]?.height || 0}
      />
    </div>
  );
};
