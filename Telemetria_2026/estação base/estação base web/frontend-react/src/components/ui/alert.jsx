import React from 'react';
import { cn } from '../../lib/utils';

const variantStyles = {
  default: 'border-[rgba(148,197,255,0.2)] bg-[#071226] text-slate-100',
  warning: 'border-[#ff6705]/50 bg-[#ff6705]/12 text-[#ffedd5]',
  destructive: 'border-[#ef4444]/60 bg-[#ef4444]/15 text-[#fee2e2]',
  info: 'border-[#3fb0fe]/45 bg-[#3fb0fe]/10 text-[#e0f2fe]',
};

const Alert = React.forwardRef(({ className, variant = 'default', ...props }, ref) => (
  <div
    ref={ref}
    role="alert"
    className={cn(
      'relative flex items-center gap-3 rounded-md border px-3 py-2 text-xs',
      variantStyles[variant] || variantStyles.default,
      className
    )}
    {...props}
  />
));
Alert.displayName = 'Alert';

const AlertTitle = React.forwardRef(({ className, ...props }, ref) => (
  <h4 ref={ref} className={cn('font-bold tracking-tight text-xs leading-tight', className)} {...props} />
));
AlertTitle.displayName = 'AlertTitle';

const AlertDescription = React.forwardRef(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-[11px] opacity-90 leading-snug', className)} {...props} />
));
AlertDescription.displayName = 'AlertDescription';

export { Alert, AlertTitle, AlertDescription };
