import { DxfGeometry } from "./dxfParser";
import { NestedPart } from "@/pages/Index";

interface NestingResult {
  parts: NestedPart[];
  efficiency: number;
}

export const nestParts = (
  geometry: DxfGeometry,
  sheetWidth: number,
  sheetHeight: number,
  quantity: number,
  spacing: number = 0.5
): NestingResult[] => {
  const results: NestingResult[] = [];
  const partWidth = geometry.width;
  const partHeight = geometry.height;

  // Calculate how many parts fit per sheet
  const partsPerRow = Math.floor(sheetWidth / (partWidth + spacing));
  const partsPerColumn = Math.floor(sheetHeight / (partHeight + spacing));
  const partsPerSheet = partsPerRow * partsPerColumn;

  if (partsPerSheet === 0) {
    // Part is too large for the sheet
    return [];
  }

  const sheetsNeeded = Math.ceil(quantity / partsPerSheet);
  let remainingParts = quantity;

  for (let sheetIndex = 0; sheetIndex < sheetsNeeded; sheetIndex++) {
    const parts: NestedPart[] = [];
    const partsInThisSheet = Math.min(partsPerSheet, remainingParts);

    let partId = 0;
    outer: for (let col = 0; col < partsPerColumn; col++) {
      for (let row = 0; row < partsPerRow; row++) {
        if (partId >= partsInThisSheet) break outer;

        parts.push({
          id: sheetIndex * partsPerSheet + partId,
          x: row * (partWidth + spacing) + spacing / 2,
          y: col * (partHeight + spacing) + spacing / 2,
          width: partWidth,
          height: partHeight,
          geometry: geometry,
        });

        partId++;
      }
    }

    const usedArea = partsInThisSheet * partWidth * partHeight;
    const totalArea = sheetWidth * sheetHeight;
    const efficiency = (usedArea / totalArea) * 100;

    results.push({ parts, efficiency });
    remainingParts -= partsInThisSheet;
  }

  return results;
};

export const nestPartsWithRotation = (
  geometry: DxfGeometry,
  sheetWidth: number,
  sheetHeight: number,
  quantity: number,
  spacing: number = 0.5
): NestingResult[] => {
  // Try both orientations and pick the best one
  const normalNesting = nestParts(geometry, sheetWidth, sheetHeight, quantity, spacing);
  
  // Create rotated geometry (swap width and height)
  const rotatedGeometry: DxfGeometry = {
    ...geometry,
    width: geometry.height,
    height: geometry.width,
    vertices: geometry.vertices.map(v => ({ x: v.y, y: geometry.width - v.x })),
  };
  
  const rotatedNesting = nestParts(rotatedGeometry, sheetWidth, sheetHeight, quantity, spacing);

  // Compare efficiency
  const normalAvgEfficiency = normalNesting.reduce((sum, r) => sum + r.efficiency, 0) / normalNesting.length;
  const rotatedAvgEfficiency = rotatedNesting.reduce((sum, r) => sum + r.efficiency, 0) / rotatedNesting.length;

  return rotatedAvgEfficiency > normalAvgEfficiency ? rotatedNesting : normalNesting;
};
