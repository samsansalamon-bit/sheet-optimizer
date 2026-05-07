import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { Loader2, Play, FileText } from "lucide-react";

interface FileQuantity {
  fileName: string;
  quantity: number;
}

interface SheetSettingsProps {
  sheetSize: "4x8" | "5x10" | "1250x2500" | "1500x3000" | "custom";
  customWidth: number;
  customHeight: number;
  quantity: number;
  spacing: number;
  fileQuantities?: FileQuantity[];
  onSheetSizeChange: (size: "4x8" | "5x10" | "1250x2500" | "1500x3000" | "custom") => void;
  onCustomWidthChange: (width: number) => void;
  onCustomHeightChange: (height: number) => void;
  onQuantityChange: (quantity: number) => void;
  onSpacingChange: (spacing: number) => void;
  onFileQuantityChange?: (index: number, quantity: number) => void;
  onProcess: () => void;
  isProcessing: boolean;
  hasFile: boolean;
}

export const SheetSettings = ({
  sheetSize,
  customWidth,
  customHeight,
  quantity,
  spacing,
  fileQuantities = [],
  onSheetSizeChange,
  onCustomWidthChange,
  onCustomHeightChange,
  onQuantityChange,
  onSpacingChange,
  onFileQuantityChange,
  onProcess,
  isProcessing,
  hasFile,
}: SheetSettingsProps) => {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="sheet-size" className="text-sm font-medium text-foreground">
          Sheet Size
        </Label>
        <Select value={sheetSize} onValueChange={onSheetSizeChange}>
          <SelectTrigger id="sheet-size" className="bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="4x8">1219mm × 2438mm (4' × 8')</SelectItem>
            <SelectItem value="5x10">1524mm × 3048mm (5' × 10')</SelectItem>
            <SelectItem value="1250x2500">1250mm × 2500mm</SelectItem>
            <SelectItem value="1500x3000">1500mm × 3000mm</SelectItem>
            <SelectItem value="custom">Custom Size (mm)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {sheetSize === "custom" && (
        <div className="space-y-3 p-4 border border-border rounded-lg bg-muted/30">
          <div className="space-y-2">
            <Label htmlFor="custom-width" className="text-sm font-medium text-foreground">
              Width (mm)
            </Label>
            <Input
              id="custom-width"
              type="number"
              min="1"
              step="1"
              value={customWidth}
              onChange={(e) => onCustomWidthChange(parseFloat(e.target.value) || 1)}
              className="bg-background"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="custom-height" className="text-sm font-medium text-foreground">
              Height (mm)
            </Label>
            <Input
              id="custom-height"
              type="number"
              min="1"
              step="1"
              value={customHeight}
              onChange={(e) => onCustomHeightChange(parseFloat(e.target.value) || 1)}
              className="bg-background"
            />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="spacing" className="text-sm font-medium text-foreground">
          Part Spacing (mm)
        </Label>
        <Input
          id="spacing"
          type="number"
          min="0"
          max="100"
          step="1"
          value={spacing}
          onChange={(e) => {
            const value = parseFloat(e.target.value);
            if (value >= 0 && value <= 100) {
              onSpacingChange(value);
            }
          }}
          className="bg-background"
          placeholder="5"
        />
        <p className="text-xs text-muted-foreground">
          Gap between parts (default: 5mm)
        </p>
      </div>

      {/* Individual File Quantities */}
      {fileQuantities.length > 0 && onFileQuantityChange ? (
        <Card className="border border-border bg-card p-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="h-5 w-5 text-primary" />
              <h4 className="text-sm font-semibold text-foreground">
                Parts Quantity (per file)
              </h4>
            </div>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
              {fileQuantities.map((file, index) => (
                <div key={index} className="space-y-2 p-3 bg-muted/30 rounded-lg border border-border/50">
                  <Label htmlFor={`file-quantity-${index}`} className="text-xs font-medium text-muted-foreground line-clamp-1">
                    {file.fileName}
                  </Label>
                  <Input
                    id={`file-quantity-${index}`}
                    type="number"
                    min="1"
                    max="1000"
                    value={file.quantity}
                    onChange={(e) => {
                      const value = parseInt(e.target.value);
                      if (value >= 1 && value <= 1000) {
                        onFileQuantityChange(index, value);
                      }
                    }}
                    className="bg-background"
                    placeholder="Enter quantity"
                  />
                </div>
              ))}
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="quantity" className="text-sm font-medium text-foreground">
            Quantity of Parts
          </Label>
          <Input
            id="quantity"
            type="number"
            min="1"
            max="1000"
            value={quantity}
            onChange={(e) => {
              const value = parseInt(e.target.value);
              if (value >= 1 && value <= 1000) {
                onQuantityChange(value);
              }
            }}
            className="bg-background"
          />
        </div>
      )}

      <Button
        onClick={onProcess}
        disabled={!hasFile || isProcessing}
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
        size="lg"
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <Play className="mr-2 h-4 w-4" />
            Generate Nesting
          </>
        )}
      </Button>
    </div>
  );
};
