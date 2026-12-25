import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Pull magnético curto (4–6px) para links/CTAs principais.
 */
export function MagneticLink({ href, children, className = '', external = false, strength = 0.16 }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e) => {
    if (reduce || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: Math.max(-6, Math.min(6, dx * strength)), y: Math.max(-5, Math.min(5, dy * strength)) });
  };

  const handleLeave = () => setOffset({ x: 0, y: 0 });

  return (
    <motion.a
      ref={ref}
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: 'spring', stiffness: 320, damping: 24, mass: 0.4 }}
      className={className}
    >
      {children}
    </motion.a>
  );
}
