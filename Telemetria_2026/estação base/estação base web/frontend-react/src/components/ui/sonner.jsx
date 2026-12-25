import React from 'react';
import { Toaster as Sonner } from 'sonner';

export function Toaster(props) {
  return (
    <Sonner
      theme="dark"
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        style: {
          background: '#0f172a',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          color: '#f1f5f9',
          fontFamily: 'var(--font-mono)',
          fontSize: '12px'
        }
      }}
      {...props}
    />
  );
}
