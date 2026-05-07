import DxfParser from "dxf-parser";

// All dimensions are stored in mm internally
export interface DxfGeometry {
  type: string;
  vertices: { x: number; y: number }[];
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;  // in mm
  height: number; // in mm
}

// Conversion constants
const INCHES_TO_MM = 25.4;
const MM_TO_INCHES = 1 / 25.4;

// Helper to convert mm to inches for internal calculations
export const mmToInches = (mm: number): number => mm * MM_TO_INCHES;

// Helper to convert inches to mm for display
export const inchesToMm = (inches: number): number => inches * INCHES_TO_MM;

export const parseDxfFile = async (file: File): Promise<DxfGeometry | null> => {
  try {
    const text = await file.text();
    const parser = new DxfParser();
    const dxf = parser.parseSync(text);

    if (!dxf || !dxf.entities || dxf.entities.length === 0) {
      throw new Error("No entities found in DXF file");
    }

    // Extract all vertices from all entities
    const allVertices: { x: number; y: number }[] = [];

    dxf.entities.forEach((entity: any) => {
      if (entity.type === "LINE") {
        // Handle LINE entities
        if (entity.vertices && entity.vertices.length >= 2) {
          allVertices.push(
            { x: entity.vertices[0].x, y: entity.vertices[0].y },
            { x: entity.vertices[1].x, y: entity.vertices[1].y }
          );
        }
      } else if (entity.type === "LWPOLYLINE" || entity.type === "POLYLINE") {
        // Handle POLYLINE entities
        if (entity.vertices) {
          entity.vertices.forEach((vertex: any) => {
            allVertices.push({ x: vertex.x, y: vertex.y });
          });
        }
      } else if (entity.type === "CIRCLE") {
        // Approximate circle with vertices
        const numPoints = 64; // More points for smoother circles
        const cx = entity.center?.x || 0;
        const cy = entity.center?.y || 0;
        const radius = entity.radius || 0;
        for (let i = 0; i < numPoints; i++) {
          const angle = (i / numPoints) * Math.PI * 2;
          allVertices.push({
            x: cx + radius * Math.cos(angle),
            y: cy + radius * Math.sin(angle),
          });
        }
      } else if (entity.type === "ARC") {
        // Approximate arc with vertices
        const numPoints = 32;
        const cx = entity.center?.x || 0;
        const cy = entity.center?.y || 0;
        const radius = entity.radius || 0;
        const startAngle = ((entity.startAngle || 0) * Math.PI) / 180;
        const endAngle = ((entity.endAngle || 360) * Math.PI) / 180;
        let angleRange = endAngle - startAngle;
        if (angleRange < 0) angleRange += Math.PI * 2;

        for (let i = 0; i <= numPoints; i++) {
          const angle = startAngle + (i / numPoints) * angleRange;
          allVertices.push({
            x: cx + radius * Math.cos(angle),
            y: cy + radius * Math.sin(angle),
          });
        }
      } else if (entity.type === "ELLIPSE") {
        // Handle ELLIPSE entities
        const numPoints = 64;
        const cx = entity.center?.x || 0;
        const cy = entity.center?.y || 0;
        const majorX = entity.majorAxisEndPoint?.x || 1;
        const majorY = entity.majorAxisEndPoint?.y || 0;
        const majorLength = Math.sqrt(majorX * majorX + majorY * majorY);
        const minorLength = majorLength * (entity.axisRatio || 1);
        const rotation = Math.atan2(majorY, majorX);
        const startAngle = entity.startAngle || 0;
        const endAngle = entity.endAngle || Math.PI * 2;

        for (let i = 0; i <= numPoints; i++) {
          const t = startAngle + (i / numPoints) * (endAngle - startAngle);
          const x = majorLength * Math.cos(t);
          const y = minorLength * Math.sin(t);
          // Rotate point
          const rotatedX = x * Math.cos(rotation) - y * Math.sin(rotation);
          const rotatedY = x * Math.sin(rotation) + y * Math.cos(rotation);
          allVertices.push({
            x: cx + rotatedX,
            y: cy + rotatedY,
          });
        }
      } else if (entity.type === "SPLINE") {
        // Use control points or fit points for spline approximation
        if (entity.controlPoints && entity.controlPoints.length > 0) {
          entity.controlPoints.forEach((point: any) => {
            allVertices.push({ x: point.x, y: point.y });
          });
        } else if (entity.fitPoints && entity.fitPoints.length > 0) {
          entity.fitPoints.forEach((point: any) => {
            allVertices.push({ x: point.x, y: point.y });
          });
        }
      } else if (entity.type === "POINT") {
        // Handle POINT entities
        if (entity.position) {
          allVertices.push({ x: entity.position.x, y: entity.position.y });
        }
      } else if (entity.type === "INSERT") {
        // Handle INSERT (block reference) - use insertion point
        if (entity.position) {
          allVertices.push({ x: entity.position.x, y: entity.position.y });
        }
      } else if (entity.type === "SOLID" || entity.type === "3DFACE") {
        // Handle SOLID and 3DFACE entities
        if (entity.points) {
          entity.points.forEach((point: any) => {
            if (point) {
              allVertices.push({ x: point.x || 0, y: point.y || 0 });
            }
          });
        }
      } else if (entity.type === "TEXT" || entity.type === "MTEXT") {
        // Handle TEXT entities - use insertion point for bounding
        if (entity.startPoint) {
          allVertices.push({ x: entity.startPoint.x, y: entity.startPoint.y });
        } else if (entity.position) {
          allVertices.push({ x: entity.position.x, y: entity.position.y });
        }
      } else if (entity.type === "DIMENSION") {
        // Handle DIMENSION entities
        if (entity.anchorPoint) {
          allVertices.push({ x: entity.anchorPoint.x, y: entity.anchorPoint.y });
        }
        if (entity.middleOfText) {
          allVertices.push({ x: entity.middleOfText.x, y: entity.middleOfText.y });
        }
      } else if (entity.type === "HATCH") {
        // Handle HATCH entities - extract boundary paths
        if (entity.boundaryPaths) {
          entity.boundaryPaths.forEach((path: any) => {
            if (path.polylines) {
              path.polylines.forEach((polyline: any) => {
                if (polyline.vertices) {
                  polyline.vertices.forEach((v: any) => {
                    allVertices.push({ x: v.x, y: v.y });
                  });
                }
              });
            }
          });
        }
      }
    });

    if (allVertices.length === 0) {
      throw new Error("No valid geometry found in DXF file");
    }

    // Calculate bounding box
    const minX = Math.min(...allVertices.map((v) => v.x));
    const minY = Math.min(...allVertices.map((v) => v.y));
    const maxX = Math.max(...allVertices.map((v) => v.x));
    const maxY = Math.max(...allVertices.map((v) => v.y));

    // Normalize vertices to start from (0, 0)
    // DXF files store dimensions in mm, so we keep them in mm
    const normalizedVertices = allVertices.map((v) => ({
      x: v.x - minX,
      y: v.y - minY,
    }));

    const width = maxX - minX;
    const height = maxY - minY;

    const geometry: DxfGeometry = {
      type: "complex",
      vertices: normalizedVertices,
      minX: 0,
      minY: 0,
      maxX: width,
      maxY: height,
      width: width,   // Stored in mm (DXF native units)
      height: height, // Stored in mm (DXF native units)
    };

    return geometry;
  } catch (error) {
    console.error("Error parsing DXF file:", error);
    return null;
  }
};

export const renderGeometryToCanvas = (
  ctx: CanvasRenderingContext2D,
  geometry: DxfGeometry,
  x: number,
  y: number,
  scale: number,
  fillColor: string = "rgba(59, 130, 246, 0.3)",
  strokeColor: string = "#2563eb"
) => {
  if (geometry.vertices.length === 0) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Draw the path
  ctx.beginPath();
  ctx.moveTo(geometry.vertices[0].x, geometry.vertices[0].y);

  for (let i = 1; i < geometry.vertices.length; i++) {
    ctx.lineTo(geometry.vertices[i].x, geometry.vertices[i].y);
  }

  ctx.closePath();

  // Fill
  ctx.fillStyle = fillColor;
  ctx.fill();

  // Stroke
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2 / scale;
  ctx.stroke();

  ctx.restore();
};
