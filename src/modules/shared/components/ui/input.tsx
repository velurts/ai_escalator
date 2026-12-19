import * as React from 'react';
import { cn } from '@/modules/shared/utils/cn';

const supportsTextSecurity =
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('-webkit-text-security', 'disc');

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, autoComplete, style, ...props }, ref) => {
    const maskWithTextSecurity = type === 'password' && supportsTextSecurity;
    return (
      <input
        type={maskWithTextSecurity ? 'text' : type}
        autoComplete={autoComplete ?? 'off'}
        style={
          maskWithTextSecurity
            ? ({ WebkitTextSecurity: 'disc', ...style } as React.CSSProperties)
            : style
        }
        className={cn(
          'flex h-11 w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[15px] font-medium text-slate-900 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123B32]/30 focus-visible:border-[#123B32] disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
