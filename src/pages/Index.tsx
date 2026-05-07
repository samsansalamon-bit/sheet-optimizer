import { useState } from "react";
import { Upload, Settings, Layers, ArrowRight, ArrowLeft } from "lucide-react";
import { FileUpload } from "@/components/FileUpload";
import { SheetSettings } from "@/components/SheetSettings";
import { NestingResults } from "@/components/NestingResults";
import { StepIndicator } from "@/components/StepIndicator";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { parseDxfFile, DxfGeometry } from "@/lib/dxfParser";
import { nestPartsWithRotation } from "@/lib/nestingAlgorithm";

export interface NestingData {
  sheets: Sheet[];
  totalParts: number;
  partsPerSheet: number[];
  efficiency: number[];
  overallEfficiency: number;
}

export interface Sheet {
  id: number;
  width: number;
  height: number;
  parts: NestedPart[];
}

export interface NestedPart {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  geometry: DxfGeometry | null;
  fileName?: string;
  fileIndex?: number;
}

const Index = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [dxfFiles, setDxfFiles] = useState<File[]>([]);
  const [sheetSize, setSheetSize] = useState<"4x8" | "5x10" | "1250x2500" | "1500x3000" | "custom">("1250x2500");
  const [customWidth, setCustomWidth] = useState<number>(1250); // mm
  const [customHeight, setCustomHeight] = useState<number>(2500); // mm
  const [quantity, setQuantity] = useState<number>(1);
  const [spacing, setSpacing] = useState<number>(5); // mm
  const [fileQuantities, setFileQuantities] = useState<{ fileName: string; quantity: number }[]>([]);
  const [nestingData, setNestingData] = useState<NestingData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsedGeometries, setParsedGeometries] = useState<Array<DxfGeometry & { fileName: string }>>([]);

  const steps = [
    { number: 1, title: "Upload Files" },
    { number: 2, title: "Configure" },
    { number: 3, title: "Results" },
  ];

  const handleFileUpload = async (files: File[]) => {
    if (files.length === 0) {
      setDxfFiles([]);
      setParsedGeometries([]);
      setFileQuantities([]);
      setNestingData(null);
      return;
    }

    setDxfFiles(files);
    setNestingData(null);
    
    toast.info(`Parsing ${files.length} DXF file(s)...`);
    
    try {
      const geometries: Array<DxfGeometry & { fileName: string }> = [];
      
      for (const file of files) {
        const geometry = await parseDxfFile(file);
        
        if (!geometry) {
          toast.error(`Failed to parse ${file.name}. Skipping this file.`);
          continue;
        }
        
        geometries.push({ ...geometry, fileName: file.name });
      }

      if (geometries.length === 0) {
        toast.error("No valid DXF files were parsed.");
        setParsedGeometries([]);
        return;
      }

      setParsedGeometries(geometries);
      
      // Initialize individual quantities for each file
      const initialQuantities = geometries.map(geo => ({
        fileName: geo.fileName,
        quantity: 1
      }));
      setFileQuantities(initialQuantities);
      
      toast.success(`${geometries.length} DXF file(s) parsed successfully!`);
    } catch (error) {
      console.error("Error parsing DXF:", error);
      toast.error("Error parsing DXF files");
      setParsedGeometries([]);
    }
  };

  const handleProcess = async () => {
    if (dxfFiles.length === 0 || parsedGeometries.length === 0) {
      toast.error("Please upload at least one valid DXF file first");
      return;
    }

    setIsProcessing(true);
    toast.info("Processing nesting layout for all parts...");

    await new Promise(resolve => setTimeout(resolve, 800));

    try {
      // All dimensions now in mm
      let sheetDimensions: { width: number; height: number };
      
      if (sheetSize === "custom") {
        sheetDimensions = { width: customWidth, height: customHeight };
      } else if (sheetSize === "4x8") {
        // 4' × 8' = 1219mm × 2438mm
        sheetDimensions = { width: 1219, height: 2438 };
      } else if (sheetSize === "5x10") {
        // 5' × 10' = 1524mm × 3048mm
        sheetDimensions = { width: 1524, height: 3048 };
      } else if (sheetSize === "1250x2500") {
        sheetDimensions = { width: 1250, height: 2500 };
      } else if (sheetSize === "1500x3000") {
        sheetDimensions = { width: 1500, height: 3000 };
      } else {
        sheetDimensions = { width: 1250, height: 2500 };
      }

      // Create a pool of all parts to be nested
      interface PartTemplate {
        geometry: DxfGeometry & { fileName: string };
        fileIndex: number;
      }
      
      const partPool: PartTemplate[] = [];
      let totalPartsNeeded = 0;

      // Validate all geometries fit and create part pool
      for (let fileIndex = 0; fileIndex < parsedGeometries.length; fileIndex++) {
        const geometry = parsedGeometries[fileIndex];
        const fileQuantity = fileQuantities[fileIndex]?.quantity || quantity;
        
        // Check if this geometry fits (dimensions already in mm)
        const testNesting = nestPartsWithRotation(geometry, sheetDimensions.width, sheetDimensions.height, 1, spacing);
        if (testNesting.length === 0) {
          const minWidth = Math.max(geometry.width, geometry.height) + spacing;
          const minHeight = Math.min(geometry.width, geometry.height) + spacing;
          const recommendedWidth = Math.ceil(minWidth / 100) * 100;
          const recommendedHeight = Math.ceil(minHeight / 100) * 100;
          
          toast.error(
            `Part "${geometry.fileName}" (${geometry.width.toFixed(1)}mm × ${geometry.height.toFixed(1)}mm) is too large for ${sheetDimensions.width}mm × ${sheetDimensions.height}mm sheet. ` +
            `Minimum recommended size: ${recommendedWidth}mm × ${recommendedHeight}mm`
          );
          setIsProcessing(false);
          return;
        }

        // Add all required copies to the pool with individual file quantity
        for (let q = 0; q < fileQuantity; q++) {
          partPool.push({ geometry, fileIndex });
        }
        totalPartsNeeded += fileQuantity;
      }

      // Calculate uniform cell size for organized grid layout
      // Find the maximum part dimensions to create consistent grid cells
      const maxPartWidth = Math.max(...partPool.map(p => p.geometry.width));
      const maxPartHeight = Math.max(...partPool.map(p => p.geometry.height));
      
      // Cell dimensions include spacing for uniform grid
      const cellWidth = maxPartWidth + spacing;
      const cellHeight = maxPartHeight + spacing;
      
      // Calculate how many parts fit in organized rows and columns
      const partsPerRow = Math.floor((sheetDimensions.width - spacing) / cellWidth);
      const partsPerColumn = Math.floor((sheetDimensions.height - spacing) / cellHeight);
      const partsPerSheet = partsPerRow * partsPerColumn;
      
      // Create sheets with organized grid layout
      const sheets: Sheet[] = [];
      let partId = 0;
      
      for (let i = 0; i < partPool.length; i++) {
        const sheetIndex = Math.floor(i / partsPerSheet);
        const positionInSheet = i % partsPerSheet;
        
        // Calculate row and column position within sheet
        const col = positionInSheet % partsPerRow;
        const row = Math.floor(positionInSheet / partsPerRow);
        
        // Create new sheet if needed
        if (!sheets[sheetIndex]) {
          sheets[sheetIndex] = {
            id: sheetIndex + 1,
            width: sheetDimensions.width,
            height: sheetDimensions.height,
            parts: []
          };
        }
        
        const { geometry, fileIndex } = partPool[i];
        
        // Calculate centered position within the grid cell for organized appearance
        const cellX = spacing + col * cellWidth;
        const cellY = spacing + row * cellHeight;
        
        // Center the part within its cell for uniform look
        const offsetX = (maxPartWidth - geometry.width) / 2;
        const offsetY = (maxPartHeight - geometry.height) / 2;
        
        sheets[sheetIndex].parts.push({
          id: partId++,
          x: cellX + offsetX,
          y: cellY + offsetY,
          width: geometry.width,
          height: geometry.height,
          geometry: geometry,
          fileName: geometry.fileName,
          fileIndex: fileIndex
        });
      }

      // Filter out any empty sheets

      // Filter out any empty sheets and re-index
      const validSheets = sheets.filter(s => s.parts.length > 0).map((s, idx) => ({
        ...s,
        id: idx + 1
      }));

      // Calculate efficiency for each sheet
      const efficiency = validSheets.map(sheet => {
        const totalPartArea = sheet.parts.reduce((sum, part) => sum + (part.width * part.height), 0);
        const sheetArea = sheet.width * sheet.height;
        return (totalPartArea / sheetArea) * 100;
      });

      const overallEfficiency = efficiency.length > 0 
        ? efficiency.reduce((a, b) => a + b, 0) / efficiency.length 
        : 0;

      setNestingData({
        sheets: validSheets,
        totalParts: totalPartsNeeded,
        partsPerSheet: validSheets.map(s => s.parts.length),
        efficiency,
        overallEfficiency,
      });

      setIsProcessing(false);
      toast.success(
        `Nesting complete! ${parsedGeometries.length} part type(s), ${totalPartsNeeded} total parts across ${validSheets.length} sheet(s) with ${overallEfficiency.toFixed(1)}% efficiency`
      );
    } catch (error) {
      console.error("Error during nesting:", error);
      toast.error("Error generating nesting layout");
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Layers className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Sheet Nesting Pro</h1>
              <p className="text-sm text-muted-foreground">Optimize metal sheet layouts with precision</p>
            </div>
          </div>
        </div>
      </header>

      {/* Step Indicator */}
      <div className="container mx-auto px-6">
        <StepIndicator 
          currentStep={currentStep} 
          steps={steps} 
          onStepClick={(step) => setCurrentStep(step)}
          canNavigateToStep={(step) => {
            // Can always go back to step 1
            if (step === 1) return true;
            // Can go to step 2 if files are parsed
            if (step === 2) return parsedGeometries.length > 0;
            // Can go to step 3 if nesting data exists
            if (step === 3) return nestingData !== null;
            return false;
          }}
        />
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-6 pb-8">
        {/* Step 1: Upload Files */}
        {currentStep === 1 && (
          <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500">
            <div className="bg-card border border-border rounded-xl p-8 shadow-lg">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Upload className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Upload DXF Files</h2>
                  <p className="text-sm text-muted-foreground">Upload up to 10 DXF files for nesting</p>
                </div>
              </div>
              <FileUpload onFileUpload={handleFileUpload} currentFiles={dxfFiles} />
              
              {parsedGeometries.length > 0 && (
                <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                  <h3 className="font-semibold text-sm mb-2">Parsed Files ({parsedGeometries.length})</h3>
                  <div className="space-y-2">
              {parsedGeometries.map((geo, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm">
                        <span className="text-foreground">{geo.fileName}</span>
                        <span className="text-muted-foreground">
                          {geo.width.toFixed(1)}mm × {geo.height.toFixed(1)}mm
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                onClick={() => setCurrentStep(2)}
                disabled={parsedGeometries.length === 0}
                size="lg"
                className="gap-2"
              >
                Next: Configure Settings
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Configure Settings */}
        {currentStep === 2 && (
          <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500">
            <div className="bg-card border border-border rounded-xl p-8 shadow-lg">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Settings className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Configure Settings</h2>
                  <p className="text-sm text-muted-foreground">Set sheet size and quantity</p>
                </div>
              </div>
              <SheetSettings
                sheetSize={sheetSize}
                customWidth={customWidth}
                customHeight={customHeight}
                quantity={quantity}
                spacing={spacing}
                fileQuantities={fileQuantities}
                onSheetSizeChange={setSheetSize}
                onCustomWidthChange={setCustomWidth}
                onCustomHeightChange={setCustomHeight}
                onQuantityChange={setQuantity}
                onSpacingChange={setSpacing}
                onFileQuantityChange={(index, newQuantity) => {
                  setFileQuantities(prev => {
                    const updated = [...prev];
                    if (updated[index]) {
                      updated[index].quantity = newQuantity;
                    }
                    return updated;
                  });
                }}
                onProcess={handleProcess}
                isProcessing={isProcessing}
                hasFile={dxfFiles.length > 0}
              />
            </div>

            <div className="flex justify-between">
              <Button
                onClick={() => setCurrentStep(1)}
                variant="outline"
                size="lg"
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button
                onClick={async () => {
                  await handleProcess();
                  if (nestingData || parsedGeometries.length > 0) {
                    setCurrentStep(3);
                  }
                }}
                disabled={isProcessing || parsedGeometries.length === 0}
                size="lg"
                className="gap-2"
              >
                {isProcessing ? "Processing..." : "Generate Nesting"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Results */}
        {currentStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex items-center justify-between max-w-7xl mx-auto">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Layers className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Nesting Results</h2>
                  <p className="text-sm text-muted-foreground">Review and export your optimized layout</p>
                </div>
              </div>
              <Button
                onClick={() => {
                  setCurrentStep(1);
                  setNestingData(null);
                }}
                variant="outline"
                size="lg"
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Start New
              </Button>
            </div>

            <div className="max-w-7xl mx-auto">
              <NestingResults data={nestingData} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
