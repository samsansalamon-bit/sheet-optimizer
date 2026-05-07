import Drawing from "dxf-writer";
import { NestingData } from "@/pages/Index";

export const exportNestingToDxf = (nestingData: NestingData, fileName: string = "nesting-layout.dxf") => {
  const drawing = new Drawing();
  
  // Process each sheet
  nestingData.sheets.forEach((sheet, sheetIndex) => {
    const layerName = `Sheet_${sheetIndex + 1}`;
    drawing.addLayer(layerName, Drawing.ACI.RED, 'CONTINUOUS');
    drawing.setActiveLayer(layerName);

    // Draw sheet boundary
    drawing.drawRect(0, 0, sheet.width, sheet.height);

    // Draw each part on the sheet
    sheet.parts.forEach((part) => {
      if (part.geometry && part.geometry.vertices.length > 0) {
        const offsetX = part.x;
        const offsetY = part.y;

        // Draw the part geometry
        const vertices = part.geometry.vertices;
        
        // Create polyline from vertices
        const points = vertices.map(v => [v.x + offsetX, v.y + offsetY] as [number, number]);
        
        if (points.length > 0) {
          // Close the polyline
          points.push(points[0]);
          drawing.drawPolyline(points);
        }
      } else {
        // Fallback: draw rectangle if no geometry available
        drawing.drawRect(part.x, part.y, part.width, part.height);
      }
    });
  });

  // Generate DXF content
  const dxfContent = drawing.toDxfString();
  
  // Create blob and download
  const blob = new Blob([dxfContent], { type: 'application/dxf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
