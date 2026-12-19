import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/modules/shared/utils/cn';

export interface SelectOption {
  label: string;
  value: string;
}

interface NativeSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  (
    {
      className,
      options,
      placeholder,
      value,
      defaultValue,
      onChange,
      onBlur,
      disabled,
      name,
      id,
      'aria-label': ariaLabel,
      ...props
    },
    forwardedRef
  ) => {
    const isControlled = value !== undefined;
    const selectRef = React.useRef<HTMLSelectElement | null>(null);
    const triggerRef = React.useRef<HTMLButtonElement | null>(null);
    const menuRef = React.useRef<HTMLDivElement | null>(null);

    const [open, setOpen] = React.useState(false);
    const [highlightedIndex, setHighlightedIndex] = React.useState<number>(-1);
    const [uncontrolledValue, setUncontrolledValue] = React.useState<string>(() =>
      defaultValue !== undefined ? String(defaultValue) : ''
    );
    const [menuPos, setMenuPos] = React.useState<{
      top: number;
      left: number;
      width: number;
      openUpward: boolean;
    }>({ top: 0, left: 0, width: 0, openUpward: false });

    const allOptions = React.useMemo<SelectOption[]>(() => {
      if (placeholder) {
        return [{ label: placeholder, value: '' }, ...options];
      }
      return options;
    }, [options, placeholder]);

    const mergedRef = React.useCallback(
      (node: HTMLSelectElement | null) => {
        selectRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
        if (node && !isControlled) {
          setUncontrolledValue(node.value);
        }
      },
      [forwardedRef, isControlled]
    );

    // Sync uncontrolled value when react-hook-form calls reset() or setValue()
    React.useEffect(() => {
      if (!isControlled && selectRef.current && selectRef.current.value !== uncontrolledValue) {
        setUncontrolledValue(selectRef.current.value);
      }
    }, [isControlled, options, uncontrolledValue]);

    const selectedValue = isControlled ? String(value ?? '') : uncontrolledValue;
    const selectedOption =
      allOptions.find((opt) => opt.value === selectedValue) ??
      (placeholder ? { label: placeholder, value: '' } : allOptions[0]);

    const updatePosition = React.useCallback(() => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const estimatedMenuHeight = Math.min(allOptions.length * 38 + 10, 248);
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < estimatedMenuHeight && rect.top > estimatedMenuHeight;

      setMenuPos({
        top: openUpward ? rect.top - 6 : rect.bottom + 6,
        left: rect.left,
        width: rect.width,
        openUpward,
      });
    }, [allOptions.length]);

    React.useEffect(() => {
      if (!open) return;
      updatePosition();

      const handleOutsideClick = (event: MouseEvent) => {
        const target = event.target as Node;
        if (
          triggerRef.current?.contains(target) ||
          menuRef.current?.contains(target)
        ) {
          return;
        }
        setOpen(false);
      };

      const handleScrollOrResize = () => updatePosition();

      document.addEventListener('mousedown', handleOutsideClick);
      window.addEventListener('resize', handleScrollOrResize);
      window.addEventListener('scroll', handleScrollOrResize, true);
      return () => {
        document.removeEventListener('mousedown', handleOutsideClick);
        window.removeEventListener('resize', handleScrollOrResize);
        window.removeEventListener('scroll', handleScrollOrResize, true);
      };
    }, [open, updatePosition]);

    const handleSelectOption = (opt: SelectOption) => {
      if (disabled) return;
      if (!isControlled) {
        setUncontrolledValue(opt.value);
      }
      if (selectRef.current) {
        selectRef.current.value = opt.value;
        const syntheticEvent = {
          target: selectRef.current,
          currentTarget: selectRef.current,
        } as React.ChangeEvent<HTMLSelectElement>;
        onChange?.(syntheticEvent);
      }
      setOpen(false);
      triggerRef.current?.focus();
    };

    const handleToggle = () => {
      if (disabled) return;
      if (!open) {
        const currentIdx = allOptions.findIndex((o) => o.value === selectedValue);
        setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
        updatePosition();
      }
      setOpen((prev) => !prev);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!open) {
          const currentIdx = allOptions.findIndex((o) => o.value === selectedValue);
          setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
          updatePosition();
          setOpen(true);
        } else {
          setHighlightedIndex((prev) => (prev + 1) % Math.max(allOptions.length, 1));
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) {
          const currentIdx = allOptions.findIndex((o) => o.value === selectedValue);
          setHighlightedIndex(currentIdx >= 0 ? currentIdx : allOptions.length - 1);
          updatePosition();
          setOpen(true);
        } else {
          setHighlightedIndex((prev) =>
            prev <= 0 ? Math.max(allOptions.length - 1, 0) : prev - 1
          );
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (open) {
          e.preventDefault();
          const opt = allOptions[highlightedIndex];
          if (opt) handleSelectOption(opt);
        } else if (e.key === ' ') {
          e.preventDefault();
          handleToggle();
        }
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    };

    const isPlaceholderShown = Boolean(placeholder && selectedValue === '');

    return (
      <div className={cn('relative w-full', className)}>
        {/* Hidden native select preserves react-hook-form register() ref, name, value, and form reset */}
        <select
          ref={mergedRef}
          name={name}
          value={isControlled ? value : undefined}
          defaultValue={!isControlled ? defaultValue : undefined}
          onChange={onChange}
          onBlur={onBlur}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <button
          ref={triggerRef}
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={ariaLabel}
          disabled={disabled}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (!open && selectRef.current && onBlur) {
              onBlur({
                target: selectRef.current,
                currentTarget: selectRef.current,
              } as React.FocusEvent<HTMLSelectElement>);
            }
          }}
          className={cn(
            'flex h-11 w-full items-center justify-between gap-2 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[15px] font-medium shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150',
            'hover:border-slate-400 hover:bg-slate-50/60',
            'focus-visible:outline-none focus-visible:border-[#123B32] focus-visible:ring-2 focus-visible:ring-[#123B32]/20',
            open && 'border-[#123B32] ring-2 ring-[#123B32]/15',
            disabled && 'cursor-not-allowed opacity-50',
            isPlaceholderShown ? 'text-slate-500' : 'text-slate-900'
          )}
        >
          <span className="truncate text-left">
            {selectedOption?.label ?? placeholder ?? 'Select...'}
          </span>
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150',
              open && 'rotate-180 text-[#123B32]'
            )}
          />
        </button>

        {open &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={menuRef}
              role="listbox"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                top: menuPos.top,
                left: menuPos.left,
                width: menuPos.width,
                transform: menuPos.openUpward ? 'translateY(-100%)' : undefined,
                zIndex: 100,
                pointerEvents: 'auto',
              }}
              className={cn(
                'pointer-events-auto max-h-60 overflow-y-auto rounded-[10px] border border-[#E2E8F0] bg-white p-1 shadow-[0_12px_30px_-6px_rgba(15,23,42,0.16),0_4px_12px_-2px_rgba(15,23,42,0.08)] animate-dropdown-in',
                menuPos.openUpward ? 'origin-bottom' : 'origin-top'
              )}
            >
              {allOptions.length === 0 ? (
                <div className="px-3 py-2 text-[14px] text-slate-600">No options available</div>
              ) : (
                allOptions.map((opt, idx) => {
                  const isSelected = opt.value === selectedValue;
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={`${opt.value}-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleSelectOption(opt)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-[7px] px-3 py-2.5 text-left text-[15px] transition-colors',
                        isSelected
                          ? 'bg-[#123B32]/10 font-semibold text-[#123B32]'
                          : isHighlighted
                          ? 'bg-slate-100 font-medium text-slate-900'
                          : 'font-medium text-slate-800 hover:bg-slate-100/80 hover:text-slate-950'
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && <Check className="h-4 w-4 shrink-0 text-[#123B32]" />}
                    </button>
                  );
                })
              )}
            </div>,
            document.body
          )}
      </div>
    );
  }
);
Select.displayName = 'Select';
