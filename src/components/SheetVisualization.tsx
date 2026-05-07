import { useEffect, useRef } from "react";
import { Sheet } from "@/pages/Index";
import { renderGeometryToCanvas } from "@/lib/dxfParser";

interface SheetVisualizationProps {
  sheet: Sheet;
}

export const SheetVisualization = ({ sheet }: SheetVisualizationProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    const maxWidth = canvas.parentElement?.clientWidth || 800;
    const scale = maxWidth / sheet.width;
    canvas.width = sheet.width * scale;
    canvas.height = sheet.height * scale;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw sheet background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw sheet border
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    const gridSize = 12 * scale; // 12 inches grid

    for (let x = 0; x <= canvas.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    for (let y = 0; y <= canvas.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Define colors for different files (up to 10)
    const fileColors = [
      { fill: "rgba(59, 130, 246, 0.3)", stroke: "#2563eb" },    // blue
      { fill: "rgba(16, 185, 129, 0.3)", stroke: "#059669" },    // green
      { fill: "rgba(245, 158, 11, 0.3)", stroke: "#d97706" },    // amber
      { fill: "rgba(239, 68, 68, 0.3)", stroke: "#dc2626" },     // red
      { fill: "rgba(168, 85, 247, 0.3)", stroke: "#7c3aed" },    // purple
      { fill: "rgba(236, 72, 153, 0.3)", stroke: "#db2777" },    // pink
      { fill: "rgba(20, 184, 166, 0.3)", stroke: "#0d9488" },    // teal
      { fill: "rgba(251, 146, 60, 0.3)", stroke: "#ea580c" },    // orange
      { fill: "rgba(132, 204, 22, 0.3)", stroke: "#65a30d" },    // lime
      { fill: "rgba(14, 165, 233, 0.3)", stroke: "#0284c7" },    // sky
    ];

    // Draw parts with real geometry
    sheet.parts.forEach((part, index) => {
      const x = part.x * scale;
      const y = part.y * scale;

      if (part.geometry) {
        // Use different colors for different files
        const colorIndex = (part.fileIndex !== undefined ? part.fileIndex : 0) % fileColors.length;
        const colors = fileColors[colorIndex];

        // Render the actual DXF geometry
        renderGeometryToCanvas(
          ctx,
          part.geometry,
          x,
          y,
          scale,
          colors.fill,
          colors.stroke
        );

        // Add part number label with file info
        const labelX = x + (part.width * scale) / 2;
        const labelY = y + (part.height * scale) / 2;
        
        ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
        const labelWidth = 45;
        const labelHeight = part.fileName ? 32 : 24;
        ctx.fillRect(labelX - labelWidth/2, labelY - labelHeight/2, labelWidth, labelHeight);
        
        // Draw border around label
        ctx.strokeStyle = colors.stroke;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(labelX - labelWidth/2, labelY - labelHeight/2, labelWidth, labelHeight);
        
        ctx.fillStyle = colors.stroke;
        ctx.font = `bold ${Math.max(11, (part.width * scale) / 10)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        
        if (part.fileName) {
          ctx.fillText(`P${index + 1}`, labelX, labelY - 7);
          ctx.font = `${Math.max(9, (part.width * scale) / 12)}px sans-serif`;
          ctx.fillText(`F${(part.fileIndex || 0) + 1}`, labelX, labelY + 7);
        } else {
          ctx.fillText(`P${index + 1}`, labelX, labelY);
        }
      }
    });

    // Draw dimensions on sides (display in mm)
    ctx.fillStyle = "#64748b";
    ctx.font = "14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    // Width dimension in mm
    ctx.fillText(`${sheet.width.toFixed(0)}mm`, canvas.width / 2, canvas.height + 20);
    
    // Height dimension in mm
    ctx.save();
    ctx.translate(-20, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`${sheet.height.toFixed(0)}mm`, 0, 0);
    ctx.restore();

  }, [sheet]);

  return (
    <div className="relative bg-muted/30 rounded-lg p-8 overflow-auto">
      <canvas
        ref={canvasRef}
        className="max-w-full mx-auto border border-border rounded shadow-lg"
      />
    </div>
  );
};
