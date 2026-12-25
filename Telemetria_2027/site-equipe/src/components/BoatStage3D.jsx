import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, useGLTF } from '@react-three/drei';
import { motion, useInView } from 'motion/react';
import * as THREE from 'three';

const BOAT_SPECS = [
  { id: 'length', label: 'comprimento', value: '6,00 m', sub: 'classe catamarã' },
  { id: 'beam', label: 'boca', value: '2,43 m', sub: 'largura máxima' },
  { id: 'weight', label: 'massa', value: '300 kg', sub: 'embarcação' }
];

/**
 * Ajusta a distância da câmera conforme a largura da tela para evitar cortes no celular.
 */
function ResponsiveCamera() {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    if (aspect < 1.05) {
      camera.position.set(5.9, 2.8, 5.9);
      camera.fov = 38;
    } else if (size.width < 640) {
      camera.position.set(5.4, 2.6, 5.4);
      camera.fov = 36;
    } else {
      camera.position.set(4.5, 2.1, 4.5);
      camera.fov = 32;
    }
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}

/**
 * Modelo 3D real do Catamarã Solar "Poraquê" exportado do Fusion (.glb otimizado).
 * Projeta âncoras 3D (proa, bombordo e centro) para coordenadas 2D do SVG overlay.
 */
function PoraqueRealModel({ mouseRef, onProject }) {
  const groupRef = useRef(null);
  const { scene } = useGLTF('/poraque.glb');
  const { camera, size } = useThree();

  const anchors = useMemo(
    () => ({
      length: new THREE.Vector3(0, 0.14, 2.55),
      beam: new THREE.Vector3(1.02, -0.04, -0.4),
      weight: new THREE.Vector3(-0.35, 0.24, 0.15)
    }),
    []
  );
  const tmp = useMemo(() => new THREE.Vector3(), []);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const targetRotZ = -mouseRef.current.x * 0.06;
    const targetRotX = 0.04 + mouseRef.current.y * 0.05;

    groupRef.current.rotation.y += delta * 0.14;
    groupRef.current.rotation.x += (targetRotX - groupRef.current.rotation.x) * 0.05;
    groupRef.current.rotation.z += (targetRotZ - groupRef.current.rotation.z) * 0.05;
    groupRef.current.position.y = Math.sin(t * 0.95) * 0.04;
    groupRef.current.updateMatrixWorld();

    if (onProject) {
      const projected = {};
      for (const [key, localVec] of Object.entries(anchors)) {
        tmp.copy(localVec).applyMatrix4(groupRef.current.matrixWorld).project(camera);
        projected[key] = {
          x: (tmp.x * 0.5 + 0.5) * size.width,
          y: (-tmp.y * 0.5 + 0.5) * size.height
        };
      }
      onProject(projected, size.width, size.height);
    }
  });

  return (
    <group ref={groupRef} rotation={[0.06, -0.58, 0]}>
      <primitive object={clonedScene} />
    </group>
  );
}

useGLTF.preload('/poraque.glb');

/**
 * Overlay SVG estilo anime.js: linhas finas 1px com cotovelo 90°, pontos de ancoragem
 * e rótulos monoespaçados nas margens (sem cards cobrindo a embarcação).
 */
function CalloutOverlay({ visible, containerRef, linesRef, dotsRef, labelsRef }) {
  const ease = [0.22, 1, 0.36, 1];

  return (
    <div
      className="pointer-events-none absolute inset-0 hidden sm:block"
      aria-hidden="true"
    >
      <svg className="h-full w-full overflow-visible">
        {/* Linha 1: Comprimento (superior direita) */}
        <motion.path
          ref={(el) => (linesRef.current.length = el)}
          fill="none"
          stroke="rgba(148,197,255,0.45)"
          strokeWidth="1"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: visible ? 1 : 0, opacity: visible ? 1 : 0 }}
          transition={{ duration: 0.75, delay: 0.15, ease }}
        />
        <motion.circle
          ref={(el) => (dotsRef.current.length = el)}
          r="2.6"
          fill="#3fb0fe"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: visible ? 1 : 0, opacity: visible ? 1 : 0 }}
          transition={{ duration: 0.35, delay: 0.05, ease }}
        />

        {/* Linha 2: Boca (inferior direita) */}
        <motion.path
          ref={(el) => (linesRef.current.beam = el)}
          fill="none"
          stroke="rgba(148,197,255,0.45)"
          strokeWidth="1"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: visible ? 1 : 0, opacity: visible ? 1 : 0 }}
          transition={{ duration: 0.75, delay: 0.32, ease }}
        />
        <motion.circle
          ref={(el) => (dotsRef.current.beam = el)}
          r="2.6"
          fill="#3fb0fe"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: visible ? 1 : 0, opacity: visible ? 1 : 0 }}
          transition={{ duration: 0.35, delay: 0.22, ease }}
        />

        {/* Linha 3: Massa (inferior esquerda) */}
        <motion.path
          ref={(el) => (linesRef.current.weight = el)}
          fill="none"
          stroke="rgba(255,103,5,0.55)"
          strokeWidth="1"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: visible ? 1 : 0, opacity: visible ? 1 : 0 }}
          transition={{ duration: 0.75, delay: 0.48, ease }}
        />
        <motion.circle
          ref={(el) => (dotsRef.current.weight = el)}
          r="2.6"
          fill="#ff6705"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: visible ? 1 : 0, opacity: visible ? 1 : 0 }}
          transition={{ duration: 0.35, delay: 0.38, ease }}
        />
      </svg>

      {/* Rótulos técnicos fora da silhueta do barco */}
      <motion.div
        ref={(el) => (labelsRef.current.length = el)}
        initial={{ opacity: 0, x: 8 }}
        animate={{ opacity: visible ? 1 : 0, x: visible ? 0 : 8 }}
        transition={{ duration: 0.45, delay: 0.55, ease }}
        className="absolute right-0 top-[10%] text-right"
      >
        <span className="block font-mono-tech text-[10px] uppercase tracking-[0.14em] text-slate-400">
          comprimento
        </span>
        <span className="mt-0.5 block font-mono-tech text-[15px] font-medium text-slate-50">
          6,00 m
        </span>
      </motion.div>

      <motion.div
        ref={(el) => (labelsRef.current.beam = el)}
        initial={{ opacity: 0, x: 8 }}
        animate={{ opacity: visible ? 1 : 0, x: visible ? 0 : 8 }}
        transition={{ duration: 0.45, delay: 0.72, ease }}
        className="absolute bottom-[16%] right-0 text-right"
      >
        <span className="block font-mono-tech text-[10px] uppercase tracking-[0.14em] text-slate-400">
          boca
        </span>
        <span className="mt-0.5 block font-mono-tech text-[15px] font-medium text-slate-50">
          2,43 m
        </span>
      </motion.div>

      <motion.div
        ref={(el) => (labelsRef.current.weight = el)}
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: visible ? 1 : 0, x: visible ? 0 : -8 }}
        transition={{ duration: 0.45, delay: 0.88, ease }}
        className="absolute bottom-[12%] left-0 text-left"
      >
        <span className="block font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#ff6705]">
          massa
        </span>
        <span className="mt-0.5 block font-mono-tech text-[15px] font-medium text-slate-50">
          300 kg
        </span>
      </motion.div>
    </div>
  );
}

export function BoatStage3D() {
  const containerRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const linesRef = useRef({});
  const dotsRef = useRef({});
  const labelsRef = useRef({});
  const inView = useInView(containerRef, { once: true, amount: 0.25 });
  const [showCallouts, setShowCallouts] = useState(true);

  const visible = inView && showCallouts;

  const handleProject = (pts, w, h) => {
    const updateLine = (key, targetX, targetY, elbowX) => {
      const p = pts[key];
      const pathEl = linesRef.current[key];
      const dotEl = dotsRef.current[key];
      if (!p || !pathEl || !dotEl) return;

      const d = `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${elbowX.toFixed(1)} ${targetY.toFixed(1)} L ${targetX.toFixed(1)} ${targetY.toFixed(1)}`;
      pathEl.setAttribute('d', d);
      dotEl.setAttribute('cx', p.x.toFixed(1));
      dotEl.setAttribute('cy', p.y.toFixed(1));
    };

    // Comprimento -> topo direito
    const lenY = h * 0.14;
    updateLine('length', w - 108, lenY, Math.min(w - 138, Math.max(pts.length.x + 28, w * 0.68)));

    // Boca -> inferior direito
    const beamY = h * 0.78;
    updateLine('beam', w - 92, beamY, Math.min(w - 122, Math.max(pts.beam.x + 24, w * 0.72)));

    // Massa -> inferior esquerdo
    const wtY = h * 0.82;
    updateLine('weight', 84, wtY, Math.max(114, Math.min(pts.weight.x - 24, w * 0.26)));
  };

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Controle discreto para exibir/ocultar cotas */}
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          onClick={() => setShowCallouts((v) => !v)}
          className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-slate-400 transition-colors hover:text-[#3fb0fe]"
        >
          {showCallouts ? 'Ocultar cotas' : 'Mostrar cotas'}
        </button>
      </div>

      <div
        onMouseMove={handleMove}
        style={{ touchAction: 'pan-y' }}
        className="relative h-[290px] w-full cursor-grab active:cursor-grabbing sm:h-[360px] md:h-[460px]"
        aria-label="Modelo 3D interativo do catamarã solar Poraquê"
      >
        <Canvas
          camera={{ position: [4.5, 2.1, 4.5], fov: 32 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true }}
          style={{ touchAction: 'pan-y' }}
        >
          <ResponsiveCamera />
          <ambientLight intensity={0.85} />
          <directionalLight position={[6, 9, 5]} intensity={1.7} color="#f8fafc" />
          <directionalLight position={[-6, 4, -5]} intensity={0.75} color="#3fb0fe" />
          <directionalLight position={[0, 1.5, -7]} intensity={0.4} color="#ff6705" />

          <Suspense fallback={null}>
            <PoraqueRealModel mouseRef={mouseRef} onProject={handleProject} />
          </Suspense>

          <ContactShadows
            position={[0, -0.45, 0]}
            opacity={0.48}
            scale={8.5}
            blur={2.4}
            far={3}
            color="#000000"
          />

          <OrbitControls
            enablePan={false}
            enableZoom={false}
            minPolarAngle={Math.PI / 4.2}
            maxPolarAngle={Math.PI / 2.02}
          />
        </Canvas>

        <CalloutOverlay
          visible={visible}
          containerRef={containerRef}
          linesRef={linesRef}
          dotsRef={dotsRef}
          labelsRef={labelsRef}
        />
      </div>

      {/* Versão limpa para celular (linha 1px sem poluir o canvas pequeno) */}
      {showCallouts && (
        <div className="mt-4 grid grid-cols-3 border-y border-white/[0.085] py-3 sm:hidden">
          {BOAT_SPECS.map((spec, idx) => (
            <motion.div
              key={spec.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: inView ? 1 : 0, y: inView ? 0 : 6 }}
              transition={{ duration: 0.4, delay: 0.1 + idx * 0.1, ease: [0.22, 1, 0.36, 1] }}
              className={`px-2 text-center ${idx > 0 ? 'border-l border-white/[0.085]' : ''}`}
            >
              <span
                className={`block font-mono-tech text-[9.5px] uppercase tracking-[0.12em] ${
                  spec.id === 'weight' ? 'text-[#ff6705]' : 'text-slate-400'
                }`}
              >
                {spec.label}
              </span>
              <span className="mt-0.5 block font-mono-tech text-[13.5px] font-medium text-slate-50">
                {spec.value}
              </span>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
