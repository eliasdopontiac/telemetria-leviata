import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useVelocity } from 'motion/react';

export function PoraquePointerBoat() {
  const layerRef = useRef(null);
  const boatRef = useRef(null);
  const x = useSpring(0, { stiffness: 100, damping: 24 });
  const y = useSpring(0, { stiffness: 100, damping: 24 });
  const opacity = useMotionValue(0);
  const velocity = useVelocity(x);
  const rotate = useTransform(velocity, [-700, 0, 700], [-7, 0, 7]);

  useEffect(() => {
    const layer = layerRef.current;
    const boat = boatRef.current;
    const section = layer.parentElement;

    const hideBoat = () => opacity.set(0);

    const followPointer = (event) => {
      if (event.pointerType !== 'mouse' || !boat.offsetWidth) return;

      const bounds = section.getBoundingClientRect();
      const halfWidth = boat.offsetWidth / 2;
      const halfHeight = boat.offsetHeight / 2;
      const targetX = Math.min(bounds.width - halfWidth, Math.max(halfWidth, event.clientX - bounds.left));
      const targetY = Math.min(bounds.height - halfHeight, Math.max(halfHeight, event.clientY - bounds.top + 32));

      if (opacity.get() === 0) {
        x.jump(targetX);
        y.jump(targetY);
        opacity.set(0.56);
        return;
      }

      x.set(targetX);
      y.set(targetY);
    };

    section.addEventListener('pointermove', followPointer, { passive: true });
    section.addEventListener('pointerleave', hideBoat);
    section.addEventListener('pointercancel', hideBoat);
    window.addEventListener('blur', hideBoat);

    return () => {
      section.removeEventListener('pointermove', followPointer);
      section.removeEventListener('pointerleave', hideBoat);
      section.removeEventListener('pointercancel', hideBoat);
      window.removeEventListener('blur', hideBoat);
    };
  }, [opacity, x, y]);

  return (
    <div ref={layerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div ref={boatRef} className="poraque-pointer-boat" style={{ x, y, rotate, opacity }}>
        <div className="poraque-pointer-boat__hull" />
        <div className="poraque-pointer-boat__deck" />
        <div className="poraque-pointer-boat__hull" />
      </motion.div>
    </div>
  );
}
