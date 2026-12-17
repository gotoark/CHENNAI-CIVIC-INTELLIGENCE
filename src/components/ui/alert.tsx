import * as React from 'react';
import { cn } from '@/lib/utils';

const alertVariants: Record<'info' | 'warning' | 'error' | 'success', string> = {
  info: 'border-blue-200 bg-blue-50/80 text-blue-950',
  warning: 'border-amber-200 bg-amber-50/90 text-amber-950',
  error: 'border-red-200 bg-red-50/90 text-red-950',
  success: 'border-emerald-200 bg-emerald-50/90 text-emerald-950',
};

export function Alert({
  variant = 'info',
  className,
  children,
}: {
  variant?: 'info' | 'warning' | 'error' | 'success';
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="alert" className={cn('rounded-xl border p-4 text-sm', alertVariants[variant], className)}>
      {children}
    </div>
  );
}
