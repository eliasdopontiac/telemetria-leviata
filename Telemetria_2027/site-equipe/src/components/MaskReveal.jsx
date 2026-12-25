import React, { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

/**
 * Revelação editorial por máscara (overflow hidden + translateY).
 * Observa o container externo (useInView) para nunca travar invisível.
 */
export function MaskReveal({ children, delay = 0, duration = 0.65, immediate = false, className = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.05 });
  const reduce = useReducedMotion();
  const visible = immediate || inView;

  return (
    <span ref={ref} className={`block overflow-hidden pb-[0.06em] ${className}`}>
      <motion.span
        className="block"
        initial={reduce ? { opacity: 0 } : { y: '100%', opacity: 0.01 }}
        animate={
          visible
            ? reduce
              ? { opacity: 1 }
              : { y: '0%', opacity: 1 }
            : undefined
        }
        transition={{
          duration: reduce ? 0.2 : duration,
          delay: reduce ? 0 : delay,
          ease: EDITORIAL_EASE
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}
