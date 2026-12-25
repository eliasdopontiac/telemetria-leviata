import React from 'react';
import { cn } from '../../lib/utils';

const Card = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'rounded-xl border border-slate-800/80 bg-slate-900/75 text-slate-100 shadow-lg backdrop-blur-sm',
      className
    )}
    {...props}
  />
));
Card.displayName = 'Card';

export { Card };
