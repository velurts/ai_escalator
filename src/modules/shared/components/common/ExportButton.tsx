import { Download, Printer } from 'lucide-react';
import { Button } from '@/modules/shared/components/ui/button';

interface ExportButtonProps {
  onExportCsv: () => void;
  onPrint?: () => void;
  disabled?: boolean;
}

export function ExportButton({ onExportCsv, onPrint, disabled }: ExportButtonProps) {
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" onClick={onExportCsv} disabled={disabled}>
        <Download className="h-3.5 w-3.5" />
        Export CSV
      </Button>
      {onPrint && (
        <Button variant="outline" size="sm" onClick={onPrint} disabled={disabled}>
          <Printer className="h-3.5 w-3.5" />
          Print
        </Button>
      )}
    </div>
  );
}
