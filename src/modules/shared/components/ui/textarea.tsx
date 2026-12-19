import * as React from 'react';
import { cn } from '@/modules/shared/utils/cn';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, autoComplete, ...props }, ref) => (
  <textarea
    autoComplete={autoComplete ?? 'off'}
    className={cn(
      'flex min-h-[84px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[15px] font-medium text-slate-900 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123B32]/30 focus-visible:border-[#123B32] disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
