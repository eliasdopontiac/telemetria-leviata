import React from 'react';

export function LeviataLogo({ height = 36, className = '' }) {
  return (
    <img
      src="/logo-leviata-white.png"
      alt="Equipe Leviatã"
      style={{ height: `${height}px` }}
      className={`w-auto select-none object-contain ${className}`}
      draggable={false}
    />
  );
}
