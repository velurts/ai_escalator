import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/modules/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/modules/shared/components/ui/dialog';

interface SuccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  message: string;
  buttonLabel?: string;
}

export function SuccessDialog({
  open,
  onOpenChange,
  title = 'Success',
  message,
  buttonLabel = 'OK',
}: SuccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm text-center">
        <DialogHeader className="items-center space-y-3 pr-0 pt-1">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#16A36A] ring-4 ring-emerald-50/70 animate-pop-in">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <DialogTitle className="font-bold text-[#0E2F28]">{title}</DialogTitle>
          <DialogDescription className="text-[15px] font-medium text-slate-700">{message}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-center">
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="min-w-[120px] bg-[#16A36A] text-white hover:bg-[#123B32]"
          >
            {buttonLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
