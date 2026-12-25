import React, { useCallback, useEffect, useRef } from 'react';
import { animate, createDrawable, stagger } from 'animejs';
import { useInView, useReducedMotion } from 'motion/react';

/**
 * Letreiro redesenhado a partir da arte do casco, com revelação por máscara.
 */
export function PoraqueWordmark({ className = '' }) {
  const svgRef = useRef(null);
  const inView = useInView(svgRef, { once: true, amount: 0.35 });
  const reduce = useReducedMotion();
  const hasPlayedRef = useRef(false);

  const playDraw = useCallback(() => {
    if (!svgRef.current) return;
    const paths = svgRef.current.querySelectorAll('.poraque-mask-stroke');
    if (!paths.length) return;

    if (reduce) {
      paths.forEach((p) => {
        p.style.strokeDasharray = 'none';
        p.style.strokeDashoffset = '0';
      });
      return;
    }

    animate(createDrawable(paths), {
      id: 'Poraque wordmark reveal',
      draw: ['0 0', '0 1'],
      ease: 'inOutQuart',
      duration: 1050,
      delay: stagger(110)
    });
  }, [reduce]);

  useEffect(() => {
    if (!inView || hasPlayedRef.current) return;
    hasPlayedRef.current = true;
    playDraw();
  }, [inView, playDraw]);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 281 45"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Poraquê"
      onClick={playDraw}
      onMouseEnter={() => {
        if (hasPlayedRef.current) playDraw();
      }}
      className={`cursor-pointer select-none ${className}`}
    >
      <defs>
        <mask id="poraque-draw-mask" maskUnits="userSpaceOnUse">
          <rect width="281" height="45" fill="black" />
          {/* P (x=3..34, y=11..42) */}
          <path
            className="poraque-mask-stroke"
            d="M 1 13 L 26 13 C 36 13 36 27 25 27 L 13 27 C 5 27 5 34 5 44"
            stroke="white"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* O (x=41..80, y=11..42) */}
          <path
            className="poraque-mask-stroke"
            d="M 60 13 C 41 13 41 40 60 40 C 79 40 79 13 60 13 Z"
            stroke="white"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* R (x=83..114, y=11..42) */}
          <path
            className="poraque-mask-stroke"
            d="M 81 13 L 106 13 C 115 13 115 26 105 26 L 94 26 C 85 26 85 33 85 44"
            stroke="white"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="poraque-mask-stroke"
            d="M 101 26 L 114 44"
            stroke="white"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* A (x=121..153, y=11..42) */}
          <path
            className="poraque-mask-stroke"
            d="M 121 44 L 137 11 L 152 11 L 152 44"
            stroke="white"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Q (x=159..202, y=11..42) */}
          <path
            className="poraque-mask-stroke"
            d="M 179 13 C 159 13 159 40 179 40 C 198 40 198 13 179 13 Z"
            stroke="white"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="poraque-mask-stroke"
            d="M 182 27 L 201 43"
            stroke="white"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* U (x=205..239, y=11..42) */}
          <path
            className="poraque-mask-stroke"
            d="M 207 9 L 207 28 C 207 41 237 41 237 28 L 237 9"
            stroke="white"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Ê (x=242..278, y=11..42) */}
          <path
            className="poraque-mask-stroke"
            d="M 240 13 L 270 13 C 279 13 279 27 268 27 L 247 27 C 239 27 239 40 249 40 L 281 40"
            stroke="white"
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Acento circunflexo (x=254..266, y=3..9) */}
          <path
            className="poraque-mask-stroke"
            d="M 250 10 L 260 2 L 270 10"
            stroke="white"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>

      <g mask="url(#poraque-draw-mask)" stroke="#fff" strokeWidth="3.8">
        <path d="M3 12.8h23.5a6.2 6.2 0 0 1 0 12.4H12.5a7.6 7.6 0 0 0-7.6 7.6v9.5" />
        <path d="M55 12.8h11c8.8 0 12.7 5.7 12.7 14.3S74.8 41 66 41H55c-8.8 0-12.1-5.3-12.1-13.9s3.3-14.3 12.1-14.3Z" />
        <path d="M83 12.8h23.8a6.2 6.2 0 0 1 0 12.4H92.5a7.6 7.6 0 0 0-7.6 7.6v9.5m4.7-15.7c4.7-1 8.2-.3 11.6 3.5l11.4 12.3" />
        <path d="m121.8 42.3 22.4-28.6a4.2 4.2 0 0 1 7.5 2.6v26" strokeLinejoin="round" />
        <path d="M173.8 12.8h11.1c8.5 0 12 5.7 12 14.3S193.4 41 184.9 41h-11.1c-8.5 0-12.6-5.3-12.6-13.9s4.1-14.3 12.6-14.3Z" />
        <path d="m181.6 27.1 18.8 15.2" />
        <path d="M207.6 11.4v17.8c0 7.7 5.7 12 15.3 12s15-4.3 15-12V11.4" />
        <path d="M242 12.8h36.5m0 13.6h-28a7.35 7.35 0 0 0 0 14.7h28" />
        <path d="m254.6 8.7 5.5-5.5 5.6 5.5" strokeWidth="2.6" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
