import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useTexture } from '@react-three/drei';
import { Pause, Play, X } from 'lucide-react';
import * as THREE from 'three';
import { CARD_TIER_CONFIG, formatCardSerial, getCardLore, SERIES_LIST, type CardItem } from '../data/cards';
import { createCardBackTexture, createCardFaceTexture } from '../utils/machineTextures';

// Lightweight custom GLSL hologram shader (laser-prism grid + view-dependent rainbow spectrum)
const HOLO_VERTEX = `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const HOLO_FRAGMENT = `
  uniform float uTime;
  uniform float uMode; // 1.0 = SSR rainbow laser-prism, 0.0 = SS gold foil
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  vec3 spectrum(float t) {
    return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
  }

  void main() {
    float ndv = clamp(dot(normalize(vNormalWorld), normalize(vViewDir)), 0.0, 1.0);
    float angleShift = (1.0 - ndv) * 2.2;

    if (uMode > 0.5) {
      // Classic 90s laser-prism square grid
      vec2 grid = fract(vUv * vec2(18.0, 26.0));
      float cell = step(0.12, grid.x) * step(0.12, grid.y);
      float cellId = fract(sin(dot(floor(vUv * vec2(18.0, 26.0)), vec2(12.9898, 78.233))) * 43758.5453);
      float sparkle = smoothstep(0.6, 1.0, sin(uTime * 2.5 + cellId * 12.0 + angleShift * 6.0));

      vec3 rainbow = spectrum(vUv.x * 0.9 + vUv.y * 0.6 + angleShift + uTime * 0.08);
      float sweep = smoothstep(0.35, 0.0, abs(fract(vUv.x * 0.8 + vUv.y * 0.5 + angleShift * 0.7 - uTime * 0.12) - 0.5));

      vec3 col = rainbow * (0.28 + cell * 0.22 + sparkle * 0.25) + vec3(1.0) * sweep * 0.35;
      float alpha = (0.16 + sweep * 0.22 + sparkle * 0.14) * smoothstep(0.0, 0.12, ndv);
      gl_FragColor = vec4(col, alpha);
    } else {
      // Warm metallic gold foil sweep for SS
      float sweep = smoothstep(0.28, 0.0, abs(fract(vUv.x * 0.75 + vUv.y * 0.45 + angleShift * 0.65 - uTime * 0.1) - 0.5));
      vec3 gold = mix(vec3(0.95, 0.72, 0.16), vec3(1.0, 0.96, 0.75), sweep);
      float alpha = (0.08 + sweep * 0.28) * smoothstep(0.0, 0.1, ndv);
      gl_FragColor = vec4(gold, alpha);
    }
  }
`;

function CardArtworkOverlay({ imageUrl }: { imageUrl: string }) {
  const tex = useTexture(imageUrl);
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
  }, [tex]);
  return (
    <mesh position={[0, 0.013, 0.019]}>
      <planeGeometry args={[1.414, 1.588]} />
      <meshStandardMaterial map={tex} roughness={0.28} metalness={0.08} />
    </mesh>
  );
}

function CardMesh3D({ card }: { card: CardItem }) {
  const series = SERIES_LIST.find((s) => s.id === card.seriesId) ?? SERIES_LIST[0];
  const isSSR = card.tier === 'ssr';
  const isSS = card.tier === 'ss';
  const hasHolo = isSSR || isSS;

  const frontTex = useMemo(() => createCardFaceTexture(card), [card]);
  const backTex = useMemo(() => createCardBackTexture(series.name, card), [series.name, card]);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  useEffect(() => () => frontTex.dispose(), [frontTex]);
  useEffect(() => () => backTex.dispose(), [backTex]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMode: { value: isSSR ? 1.0 : 0.0 },
    }),
    [isSSR]
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  const cfg = CARD_TIER_CONFIG[card.tier];

  return (
    <group>
      {/* Card metallic thickness core */}
      <mesh>
        <boxGeometry args={[1.6, 2.24, 0.032]} />
        <meshStandardMaterial color={cfg.borderColor} metalness={0.75} roughness={0.28} />
      </mesh>

      {/* Front artwork face */}
      <mesh position={[0, 0, 0.018]}>
        <planeGeometry args={[1.56, 2.2]} />
        <meshStandardMaterial map={frontTex} roughness={0.26} metalness={hasHolo ? 0.25 : 0.08} />
      </mesh>

      {/* Real card artwork texture overlay when imageUrl is available */}
      {card.imageUrl && (
        <Suspense fallback={null}>
          <CardArtworkOverlay imageUrl={card.imageUrl} />
        </Suspense>
      )}

      {/* Back KartuKrek face */}
      <mesh position={[0, 0, -0.018]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.56, 2.2]} />
        <meshStandardMaterial map={backTex} roughness={0.38} metalness={0.1} />
      </mesh>

      {/* Real view-dependent hologram foil layer (strictly inside the card!) */}
      {hasHolo && (
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[1.54, 2.18]} />
          <shaderMaterial
            ref={matRef}
            vertexShader={HOLO_VERTEX}
            fragmentShader={HOLO_FRAGMENT}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}
    </group>
  );
}

interface Card3DModalProps {
  card: CardItem | null;
  onClose: () => void;
}

export function Card3DModal({ card, onClose }: Card3DModalProps) {
  const [autoRotate, setAutoRotate] = useState(true);
  if (!card) return null;

  const cfg = CARD_TIER_CONFIG[card.tier];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/88 p-4"
      onClick={onClose}
    >
      <div
        className="animate-pop-in relative w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#120a0c] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${cfg.badgeClass}`}>
              {cfg.code}
            </span>
            <div>
              <p className="font-display text-sm font-bold leading-tight text-white">{card.name}</p>
              <p className="font-mono text-[10px] text-slate-400">{formatCardSerial(card)} • Inspect 3D 360°</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              aria-label={autoRotate ? 'Jeda putar' : 'Putar otomatis'}
              className="rounded-full bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
            >
              {autoRotate ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="rounded-full bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="h-[390px] w-full bg-[radial-gradient(circle_at_center,#271216_0%,#090506_100%)]">
          <Canvas
            dpr={[1, 1.75]}
            gl={{ powerPreference: 'default', antialias: true }}
            camera={{ position: [0, 0, 3.8], fov: 40 }}
          >
            <ambientLight intensity={0.9} />
            <directionalLight position={[3, 4, 5]} intensity={1.3} />
            <directionalLight position={[-3, -2, -4]} intensity={0.7} color="#bae6fd" />
            <Suspense fallback={null}>
              <CardMesh3D card={card} />
            </Suspense>
            <OrbitControls
              enablePan={false}
              autoRotate={autoRotate}
              autoRotateSpeed={2.2}
              minDistance={2.5}
              maxDistance={5.5}
            />
          </Canvas>
        </div>

        <div className="border-t border-white/10 px-4 py-3 text-center">
          <p className="text-[11px] font-medium leading-relaxed text-amber-100/90">
            “{getCardLore(card)}”
          </p>
          <p className="mt-1 text-[10px] text-slate-400">
            Geser untuk memutar kartu 360° &amp; lihat pantulan hologramnya.
          </p>
        </div>
      </div>
    </div>
  );
}
