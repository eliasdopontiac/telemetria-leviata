import React from 'react';

export default function LeviataLogo({ height = 34 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
      <img
        src="/emblema-leviata.svg"
        alt="Emblema Equipe Leviatã"
        style={{ height, width: 'auto', display: 'block', flexShrink: 0 }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
        <span style={{
          fontFamily: 'var(--font-sans)',
          fontSize: 10,
          fontWeight: 600,
          color: 'var(--text-muted)',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
        }}>
          Equipe
        </span>
        <span style={{
          fontFamily: 'var(--font-sans)',
          fontSize: 17,
          fontWeight: 800,
          color: '#f8fafc',
          letterSpacing: '-0.02em',
          lineHeight: 1.05,
        }}>
          Leviatã
        </span>
      </div>
    </div>
  );
}
