import { useCallback } from "react";
import { Upload, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FileUploadProps {
  onFileUpload: (files: File[]) => void;
  currentFiles: File[];
}

export const FileUpload = ({ onFileUpload, currentFiles }: FileUploadProps) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer.files).filter(f => 
        f.name.toLowerCase().endsWith('.dxf')
      );
      if (files.length > 0) {
        const newFiles = [...currentFiles, ...files].slice(0, 10);
        onFileUpload(newFiles);
      }
    },
    [onFileUpload, currentFiles]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []).filter(f => 
        f.name.toLowerCase().endsWith('.dxf')
      );
      if (files.length > 0) {
        const newFiles = [...currentFiles, ...files].slice(0, 10);
        onFileUpload(newFiles);
      }
    },
    [onFileUpload, currentFiles]
  );

  const handleRemoveFile = (index: number) => {
    const newFiles = currentFiles.filter((_, i) => i !== index);
    onFileUpload(newFiles);
  };

  return (
    <div className="space-y-4">
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer bg-muted/30"
      >
        <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-sm text-foreground font-medium mb-2">
          Drag & drop your DXF files here
        </p>
        <p className="text-xs text-muted-foreground mb-2">
          {currentFiles.length > 0 ? `${currentFiles.length} of 10 files uploaded` : 'Up to 10 files'}
        </p>
        <label htmlFor="file-upload">
          <Button 
            variant="secondary" 
            asChild 
            disabled={currentFiles.length >= 10}
          >
            <span className="cursor-pointer">Browse Files</span>
          </Button>
        </label>
        <input
          id="file-upload"
          type="file"
          accept=".dxf"
          multiple
          onChange={handleFileInput}
          className="hidden"
        />
      </div>

      {currentFiles.length > 0 && (
        <div className="space-y-2">
          {currentFiles.map((file, index) => (
            <div key={`${file.name}-${index}`} className="border border-success bg-success/10 rounded-lg p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="h-6 w-6 text-success" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveFile(index)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
