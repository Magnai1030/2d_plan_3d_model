'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Check, Download } from 'lucide-react';

interface Props {
  onExport: () => Promise<void>;
}

export function ExportPanel({ onExport }: Props) {
  const [exporting, setExporting] = useState(false);
  const [done, setDone] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    setDone(false);
    try {
      await onExport();
      setDone(true);
      setTimeout(() => setDone(false), 3000);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="p-3 border-t border-border mt-auto">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Export</h3>
      <Button
        className="w-full justify-center"
        onClick={handleExport}
        disabled={exporting}
      >
        {exporting ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Exporting...
          </>
        ) : done ? (
          <>
            <Check className="w-3.5 h-3.5" />
            Downloaded!
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5" />
            Download .glb
          </>
        )}
      </Button>
      <p className="text-xs text-muted-foreground/60 mt-2 text-center">GLTF Binary format</p>
    </div>
  );
}
