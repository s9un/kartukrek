import { Component, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls, useTexture } from '@react-three/drei';
import { Coins, RotateCw, Sparkles } from 'lucide-react';
import * as THREE from 'three';
import type { CardItem, CardSeriesInfo } from '../data/cards';
import {
  createCardFaceTexture,
  createCoinPlateLabelTexture,
  createInstructionTexture,
  createKnobArrowTexture,
  createPosterTexture,
} from '../utils/machineTextures';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type MachinePhase = 'idle' | 'inserting' | 'cranking' | 'dispensing' | 'ready';

interface CanvasErrorBoundaryProps {
  onError: () => void;
  fallback: ReactNode;
  children: ReactNode;
}

class CanvasErrorBoundary extends Component<CanvasErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface MachineModelProps {
  series: CardSeriesInfo;
  phase: MachinePhase;
  krekCount: number;
  dispensedCard: CardItem | null;
  hideTooltips: boolean;
  onCoinSlotClick: () => void;
  onKnobTurn: () => void;
  onCardClick: () => void;
  isHigh: boolean;
}

const KNURL_ANGLES = Array.from({ length: 18 }, (_, i) => (i * Math.PI * 2) / 18);

function DispensedCardArt({ imageUrl }: { imageUrl: string }) {
  const tex = useTexture(imageUrl);
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
  }, [tex]);
  return (
    <mesh position={[0, 0.006, 0.007]}>
      <planeGeometry args={[0.598, 0.664]} />
      <meshStandardMaterial map={tex} roughness={0.28} metalness={0.08} />
    </mesh>
  );
}

function PosterSSRPreview({ imageUrl }: { imageUrl: string }) {
  const tex = useTexture(imageUrl);
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
  }, [tex]);
  return (
    <group position={[0, 0.09, 0.029]}>
      {/* Rainbow-gold foil display backing */}
      <mesh position={[0, 0, -0.001]}>
        <planeGeometry args={[0.62, 0.8]} />
        <meshStandardMaterial
          color="#fde047"
          emissive="#f59e0b"
          emissiveIntensity={0.22}
          metalness={0.65}
          roughness={0.25}
        />
      </mesh>
      <mesh>
        <planeGeometry args={[0.56, 0.74]} />
        <meshStandardMaterial map={tex} roughness={0.26} metalness={0.08} />
      </mesh>
    </group>
  );
}

const KartuKrekMachineModel = memo(function KartuKrekMachineModel({
  series,
  phase,
  krekCount,
  dispensedCard,
  hideTooltips,
  onCoinSlotClick,
  onKnobTurn,
  onCardClick,
  isHigh,
}: MachineModelProps) {
  const knobRef = useRef<THREE.Group>(null);
  const coinRef = useRef<THREE.Mesh>(null);
  const cardRef = useRef<THREE.Mesh>(null);
  const knobAngleRef = useRef(0);
  const coinProgressRef = useRef(0);
  const cardSlideRef = useRef(0);
  const dragStartXRef = useRef<number | null>(null);
  const dragAccumRef = useRef(0);

  const posterTex = useMemo(() => createPosterTexture(series), [series]);
  const instructionTex = useMemo(() => createInstructionTexture(series.coinCost), [series.coinCost]);
  const knobArrowTex = useMemo(() => createKnobArrowTexture(), []);
  const coinLabelTex = useMemo(() => createCoinPlateLabelTexture(series.coinCost), [series.coinCost]);
  const cardFaceTex = useMemo(() => createCardFaceTexture(dispensedCard), [dispensedCard]);

  useEffect(() => () => posterTex.dispose(), [posterTex]);
  useEffect(() => () => instructionTex.dispose(), [instructionTex]);
  useEffect(() => () => knobArrowTex.dispose(), [knobArrowTex]);
  useEffect(() => () => coinLabelTex.dispose(), [coinLabelTex]);
  useEffect(() => () => cardFaceTex.dispose(), [cardFaceTex]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // 1. Rotate white knob clockwise by 3 full turns per tap (15 full turns total after 5 kreks!)
    const targetKnobAngle = -krekCount * (Math.PI * 2 * 3);
    knobAngleRef.current = THREE.MathUtils.lerp(knobAngleRef.current, targetKnobAngle, dt * 7.5);
    if (knobRef.current) {
      knobRef.current.rotation.z = knobAngleRef.current;
    }

    // 2. Coin fly-in animation
    if (phase === 'inserting') {
      coinProgressRef.current = Math.min(1, coinProgressRef.current + dt * 2.1);
    } else {
      coinProgressRef.current = 0;
    }
    if (coinRef.current) {
      const p = coinProgressRef.current;
      coinRef.current.visible = phase === 'inserting';
      if (phase === 'inserting') {
        coinRef.current.position.set(
          0.74,
          1.45 - Math.sin(p * Math.PI) * 0.02 - p * 0.25,
          1.05 - p * 0.56
        );
        coinRef.current.rotation.y = p * Math.PI * 2;
      }
    }

    // 3. Card slide-out animation; disappear immediately after tap (no slide-back-in)
    const shouldShowCard = phase === 'dispensing' || phase === 'ready';
    if (shouldShowCard) {
      cardSlideRef.current = THREE.MathUtils.lerp(cardSlideRef.current, 1, dt * 6.5);
    } else {
      cardSlideRef.current = 0;
    }
    if (cardRef.current) {
      const showCard = shouldShowCard && cardSlideRef.current > 0.03;
      cardRef.current.visible = showCard;
      cardRef.current.position.z = 0.22 + cardSlideRef.current * 0.72;
      cardRef.current.position.y = 0.14 - cardSlideRef.current * 0.04;
    }
  });

  const handleKnobPointerDown = (e: { stopPropagation: () => void; clientX: number }) => {
    e.stopPropagation();
    dragStartXRef.current = e.clientX;
    dragAccumRef.current = 0;
  };

  const handleKnobPointerMove = (e: { stopPropagation: () => void; clientX: number }) => {
    if (dragStartXRef.current === null) return;
    e.stopPropagation();
    const dx = e.clientX - dragStartXRef.current;
    dragAccumRef.current += dx;
    dragStartXRef.current = e.clientX;
    if (Math.abs(dragAccumRef.current) >= 24) {
      dragAccumRef.current = 0;
      onKnobTurn();
    }
  };

  const handleKnobPointerUp = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (dragStartXRef.current !== null && Math.abs(dragAccumRef.current) < 6) {
      onKnobTurn();
    }
    dragStartXRef.current = null;
    dragAccumRef.current = 0;
  };

  const redBody = '#c81d25';
  const redDark = '#991b1b';
  const whiteMetal = '#dde2e8';

  return (
    <group position={[0, -0.35, 0]}>
      {/* === 4 LIGHT GRAY METAL STAND LEGS & BASE RAILS === */}
      {[
        [-0.98, -1.02, -0.46],
        [0.98, -1.02, -0.46],
        [-0.98, -1.02, 0.46],
        [0.98, -1.02, 0.46],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]} castShadow={isHigh}>
          <boxGeometry args={[0.1, 1.35, 0.1]} />
          <meshStandardMaterial color={whiteMetal} roughness={0.42} metalness={0.35} />
        </mesh>
      ))}
      {/* Lower side bars connecting front & back legs */}
      {[-0.98, 0.98].map((x) => (
        <mesh key={x} position={[x, -0.82, 0]}>
          <boxGeometry args={[0.08, 0.08, 1.0]} />
          <meshStandardMaterial color={whiteMetal} roughness={0.42} metalness={0.35} />
        </mesh>
      ))}
      {/* Vertical decorative side clamp pillars (matching the Bandai/RT75 white rails) */}
      {[-1.02, 1.02].map((x) => (
        <mesh key={`rail-${x}`} position={[x, 0.35, 0.46]}>
          <boxGeometry args={[0.08, 2.25, 0.09]} />
          <meshStandardMaterial color={whiteMetal} roughness={0.38} metalness={0.4} />
        </mesh>
      ))}

      {/* === MAIN RED KARTUKREK CABINET BODY === */}
      {/* Upper cabinet housing */}
      <mesh position={[0, 1.18, 0]} castShadow={isHigh} receiveShadow={isHigh}>
        <boxGeometry args={[2.02, 1.88, 0.98]} />
        <meshStandardMaterial color={redBody} roughness={0.28} metalness={0.12} />
      </mesh>
      {/* Stepped lower dispensing bay (protrudes slightly forward like real KartuKrek machine) */}
      <mesh position={[0, -0.22, 0.06]} castShadow={isHigh} receiveShadow={isHigh}>
        <boxGeometry args={[2.02, 1.04, 1.1]} />
        <meshStandardMaterial color={redBody} roughness={0.28} metalness={0.12} />
      </mesh>
      {/* Dark top lip between upper poster section and lower bay */}
      <mesh position={[0, 0.27, 0.56]}>
        <boxGeometry args={[2.02, 0.06, 0.14]} />
        <meshStandardMaterial color={redDark} roughness={0.35} />
      </mesh>

      {/* === TOP CENTER CHROME LOCK === */}
      <group position={[-0.08, 1.93, 0.49]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.04, 18]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0, 0.022]}>
          <boxGeometry args={[0.025, 0.11, 0.015]} />
          <meshStandardMaterial color="#0f172a" roughness={0.8} />
        </mesh>
      </group>

      {/* === FRONT SERIES POSTER DISPLAY FRAME === */}
      <group position={[-0.22, 1.08, 0.5]}>
        {/* Red recessed bezel */}
        <mesh position={[0, 0, -0.01]}>
          <boxGeometry args={[1.34, 1.56, 0.06]} />
          <meshStandardMaterial color="#ef4444" roughness={0.32} />
        </mesh>
        {/* Series poster artwork */}
        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[1.22, 1.44]} />
          <meshStandardMaterial map={posterTex} roughness={0.35} metalness={0.05} />
        </mesh>
        {/* Spotlight SSR AP1 • 050 preview card on the front poster */}
        {series.id === 'aegis-prime' && (
          <Suspense fallback={null}>
            <PosterSSRPreview imageUrl="/cards/aegis-prime/ssr-050.webp" />
          </Suspense>
        )}
        {/* Subtle acrylic glass sheen */}
        <mesh position={[0, 0, 0.032]}>
          <planeGeometry args={[1.22, 1.44]} />
          <meshStandardMaterial
            color="#ffffff"
            transparent
            opacity={isHigh ? 0.09 : 0.05}
            roughness={0.1}
            metalness={0.4}
          />
        </mesh>
        {/* Classic gold/cream top awning trim over poster */}
        <mesh position={[0, 0.78, 0.05]}>
          <boxGeometry args={[1.34, 0.07, 0.09]} />
          <meshStandardMaterial color="#e5cb8a" roughness={0.36} metalness={0.2} />
        </mesh>
      </group>

      {/* === RIGHT-SIDE CHROME COIN MECHANISM PLATE === */}
      <group
        position={[0.74, 1.06, 0.5]}
        onClick={(e) => {
          e.stopPropagation();
          onCoinSlotClick();
        }}
      >
        {/* White price/instruction sticker above coin slot */}
        <mesh position={[0, 0.57, 0.01]}>
          <planeGeometry args={[0.3, 0.3]} />
          <meshStandardMaterial map={coinLabelTex} roughness={0.5} />
        </mesh>
        {/* Metallic coin bezel plate */}
        <mesh position={[0, -0.02, 0.01]}>
          <boxGeometry args={[0.28, 0.78, 0.04]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.24} />
        </mesh>
        {/* Vertical dark coin insertion slot */}
        <mesh position={[0, 0.14, 0.035]}>
          <boxGeometry args={[0.032, 0.24, 0.02]} />
          <meshStandardMaterial color="#09090b" roughness={0.9} />
        </mesh>
        {/* Highlight ring & interactive tooltip when ready to insert coin */}
        {phase === 'idle' && (
          <>
            <mesh position={[0, 0.14, 0.042]}>
              <ringGeometry args={[0.09, 0.115, 24]} />
              <meshBasicMaterial color="#fde047" transparent opacity={0.85} />
            </mesh>
            {!hideTooltips && (
              <Html position={[0, 0.34, 0.12]} center zIndexRange={[10, 0]}>
                <button
                  type="button"
                  onClick={onCoinSlotClick}
                  className="animate-tooltip-float group relative flex items-center gap-2 whitespace-nowrap rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-[#2b1418] to-[#17090c] px-4 py-2.5 text-left text-xs font-extrabold tracking-wide text-amber-100 shadow-[0_10px_28px_rgba(251,191,36,0.5)] transition-transform duration-150 hover:scale-105 active:scale-95 sm:text-sm"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/50">
                    <Coins className="h-4 w-4" />
                  </span>
                  <span>Tap/Klik untuk Masukkan KKCoin ({series.coinCost})</span>
                  <span className="absolute left-1/2 top-full -translate-x-1/2 border-[8px] border-transparent border-t-amber-300" />
                </button>
              </Html>
            )}
          </>
        )}
        {/* Small chrome return lever / button */}
        <mesh position={[0, -0.1, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.055, 0.04, 14]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18} />
        </mesh>
        {/* Recessed coin return cup */}
        <mesh position={[0, -0.28, 0.032]}>
          <boxGeometry args={[0.16, 0.14, 0.025]} />
          <meshStandardMaterial color="#18181b" roughness={0.85} />
        </mesh>
      </group>

      {/* === ANIMATED GOLD COIN === */}
      <mesh ref={coinRef} visible={false} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.085, 0.085, 0.024, 20]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.88} roughness={0.18} emissive="#d97706" emissiveIntensity={0.25} />
      </mesh>

      {/* === CARD DISPENSING SLOT (LOWER LEFT) === */}
      <group position={[-0.3, 0.14, 0.56]}>
        <mesh>
          <boxGeometry args={[0.96, 0.08, 0.14]} />
          <meshStandardMaterial color="#09090b" roughness={0.9} />
        </mesh>
        {/* Teaser glow at KREK 4/5 before an SS (gold) or SSR (rainbow) card slides out */}
        {phase === 'cranking' &&
          krekCount >= 4 &&
          (dispensedCard?.tier === 'ss' || dispensedCard?.tier === 'ssr') && (
            <>
              <mesh position={[0, 0, 0.072]}>
                <planeGeometry args={[0.9, 0.045]} />
                <meshBasicMaterial
                  color={dispensedCard.tier === 'ssr' ? '#f472b6' : '#facc15'}
                  transparent
                  opacity={0.95}
                />
              </mesh>
              <pointLight
                position={[0, 0.02, 0.22]}
                color={dispensedCard.tier === 'ssr' ? '#e879f9' : '#fbbf24'}
                intensity={dispensedCard.tier === 'ssr' ? 3.2 : 2.1}
                distance={2.2}
              />
            </>
          )}
        {/* Slight red shelf lip right under the slot */}
        <mesh position={[0, -0.055, 0.04]}>
          <boxGeometry args={[1.02, 0.035, 0.12]} />
          <meshStandardMaterial color={redDark} roughness={0.35} />
        </mesh>
      </group>

      {/* === SLIDING 3D DISPENSED CARD === */}
      <group>
        <mesh
          ref={cardRef}
          visible={false}
          position={[-0.3, 0.14, 0.22]}
          rotation={[-Math.PI / 2 + 0.08, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onCardClick();
          }}
        >
          <boxGeometry args={[0.66, 0.92, 0.012]} />
          <meshStandardMaterial map={cardFaceTex} roughness={0.28} metalness={0.18} />
          {dispensedCard?.imageUrl && (
            <Suspense fallback={null}>
              <DispensedCardArt imageUrl={dispensedCard.imageUrl} />
            </Suspense>
          )}
        </mesh>
        {phase === 'ready' && !hideTooltips && (
          <Html position={[-0.3, 0.5, 1.04]} center zIndexRange={[10, 0]}>
            <button
              type="button"
              onClick={onCardClick}
              className="animate-tooltip-float group relative flex items-center gap-2 whitespace-nowrap rounded-2xl border-2 border-emerald-300 bg-gradient-to-b from-emerald-900 to-[#062119] px-4 py-2.5 text-left text-xs font-extrabold tracking-wide text-emerald-50 shadow-[0_10px_28px_rgba(16,185,129,0.55)] transition-transform duration-150 hover:scale-105 active:scale-95 sm:text-sm"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-300/50">
                <Sparkles className="h-4 w-4" />
              </span>
              <span>Tap/Klik untuk Ambil Kartu</span>
              <span className="absolute left-1/2 top-full -translate-x-1/2 border-[8px] border-transparent border-t-emerald-300" />
            </button>
          </Html>
        )}
      </group>

      {/* === ICONIC LARGE WHITE KNURLED DIAL KNOB (LOWER RIGHT) === */}
      <group
        position={[0.56, 0.01, 0.59]}
        onPointerDown={handleKnobPointerDown}
        onPointerMove={handleKnobPointerMove}
        onPointerUp={handleKnobPointerUp}
        onPointerLeave={() => {
          dragStartXRef.current = null;
          dragAccumRef.current = 0;
        }}
      >
        {/* Recessed red circular collar around knob */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.01]}>
          <cylinderGeometry args={[0.38, 0.4, 0.08, 28]} />
          <meshStandardMaterial color={redDark} roughness={0.32} />
        </mesh>

        {/* Rotating white knob */}
        <group ref={knobRef}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.1]} castShadow={isHigh}>
            <cylinderGeometry args={[0.32, 0.34, 0.22, 28]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.26} metalness={0.05} />
          </mesh>
          {/* Knurled grip ridges around cylinder edge */}
          {KNURL_ANGLES.map((angle, i) => (
            <mesh
              key={i}
              position={[Math.cos(angle) * 0.325, Math.sin(angle) * 0.325, 0.1]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[0.032, 0.028, 0.18]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.38} />
            </mesh>
          ))}
          {/* Flat front face with bold black clockwise arrow */}
          <mesh position={[0, 0, 0.214]}>
            <circleGeometry args={[0.27, 28]} />
            <meshStandardMaterial map={knobArrowTex} roughness={0.35} />
          </mesh>
        </group>

        {/* Subtle glowing ring & interactive tooltip prompting user when coin is inserted */}
        {phase === 'cranking' && (
          <>
            <mesh position={[0, 0, 0.04]}>
              <ringGeometry args={[0.39, 0.43, 32]} />
              <meshBasicMaterial color="#fde047" transparent opacity={0.9} />
            </mesh>
            {!hideTooltips && (
              <Html position={[0, 0.64, 0.34]} center zIndexRange={[10, 0]}>
                <button
                  type="button"
                  onClick={onKnobTurn}
                  className="animate-tooltip-float group relative flex items-center gap-2 whitespace-nowrap rounded-2xl border-2 border-white bg-gradient-to-b from-[#2b1418] to-[#17090c] px-4 py-2.5 text-left text-xs font-extrabold tracking-wide text-white shadow-[0_10px_28px_rgba(255,255,255,0.42)] transition-transform duration-150 hover:scale-105 active:scale-95 sm:text-sm"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white/15 text-amber-200 ring-1 ring-white/40">
                    <RotateCw className="h-4 w-4" />
                  </span>
                  <span>Tap/Klik untuk Putar</span>
                  <span className="absolute left-1/2 top-full -translate-x-1/2 border-[8px] border-transparent border-t-white" />
                </button>
              </Html>
            )}
          </>
        )}
      </group>

      {/* === LOWER 3-STEP INSTRUCTION DECAL === */}
      <mesh position={[0, -0.44, 0.615]}>
        <planeGeometry args={[1.66, 0.6]} />
        <meshStandardMaterial map={instructionTex} roughness={0.45} />
      </mesh>
    </group>
  );
});

interface KartuKrekMachineSceneProps {
  series: CardSeriesInfo;
  phase: MachinePhase;
  krekCount: number;
  dispensedCard: CardItem | null;
  graphicsQuality: GraphicsQuality;
  paused?: boolean;
  onAutoFallbackLow: () => void;
  onCoinSlotClick: () => void;
  onKnobTurn: () => void;
  onCardClick: () => void;
  onReadyChange?: (ready: boolean) => void;
}

export const KartuKrekMachineScene = memo(function KartuKrekMachineScene({
  series,
  phase,
  krekCount,
  dispensedCard,
  graphicsQuality,
  paused = false,
  onAutoFallbackLow,
  onCoinSlotClick,
  onKnobTurn,
  onCardClick,
  onReadyChange,
}: KartuKrekMachineSceneProps) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const isLow = graphicsQuality === 'low';
  const isHigh = graphicsQuality === 'high';
  const dpr: [number, number] = isLow ? [1, 1.15] : isHigh ? [1, 1.75] : [1, 1.4];

  const [readyQuality, setReadyQuality] = useState<GraphicsQuality | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const activeQualityRef = useRef<GraphicsQuality>(graphicsQuality);
  const sceneReady = readyQuality === graphicsQuality;

  useEffect(() => {
    activeQualityRef.current = graphicsQuality;
    onReadyChange?.(sceneReady);
  }, [graphicsQuality, onReadyChange, sceneReady]);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [graphicsQuality]);

  const handleFallback = useCallback(() => {
    if (!isLow) onAutoFallbackLow();
  }, [isLow, onAutoFallbackLow]);

  return (
    <div className="relative h-full w-full">
      {!sceneReady && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#14090b]">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-red-400/25 border-t-red-400" />
          <p className="text-xs font-medium text-red-100/80">Memuat mesin KartuKrek...</p>
        </div>
      )}

      <CanvasErrorBoundary
        key={graphicsQuality}
        onError={handleFallback}
        fallback={
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#14090b] px-6 text-center text-slate-200">
            <p className="font-display text-lg font-bold text-white">Gagal memuat grafis 3D</p>
            <p className="text-xs text-slate-400">
              Coba turunkan kualitas grafis ke Rendah di menu atau muat ulang halaman.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-red-500/20 px-4 py-2 text-xs font-bold text-red-200 ring-1 ring-red-400/40"
            >
              Muat Ulang
            </button>
          </div>
        }
      >
        <Canvas
          frameloop={paused ? 'demand' : 'always'}
          shadows={isHigh}
          dpr={dpr}
          gl={{ powerPreference: 'default', antialias: !isLow }}
          onCreated={({ gl }) => {
            setReadyQuality(graphicsQuality);
            cleanupRef.current?.();
            const el = gl.domElement;
            const q = graphicsQuality;
            let disposed = false;
            const onLost = (ev: Event) => {
              ev.preventDefault();
              if (disposed || activeQualityRef.current !== q) return;
              handleFallback();
            };
            el.addEventListener('webglcontextlost', onLost, { once: true });
            cleanupRef.current = () => {
              disposed = true;
              el.removeEventListener('webglcontextlost', onLost);
            };
          }}
          camera={{
            position: isMobile ? [0.15, 0.9, 6.2] : [0.25, 0.8, 5.2],
            fov: isMobile ? 46 : 42,
            near: 0.1,
            far: 40,
          }}
          className="h-full w-full touch-none"
        >
          <color attach="background" args={['#14090b']} />
          <fog attach="fog" args={['#14090b', 9, 22]} />

          <ambientLight intensity={isLow ? 0.95 : 0.72} />
          <hemisphereLight args={['#fff1f2', '#271215', isLow ? 0.55 : 0.42]} />
          <directionalLight
            position={[3.5, 6, 5]}
            intensity={1.35}
            castShadow={isHigh}
            shadow-mapSize-width={512}
            shadow-mapSize-height={512}
          />
          {!isLow && (
            <>
              <pointLight position={[-2.2, 2.2, 2.5]} intensity={1.1} distance={8} color="#fde68a" />
              <pointLight position={[2.2, 1.0, 2.2]} intensity={0.85} distance={7} color="#fca5a5" />
            </>
          )}

          <Suspense fallback={null}>
            <KartuKrekMachineModel
              series={series}
              phase={phase}
              krekCount={krekCount}
              dispensedCard={dispensedCard}
              hideTooltips={paused || !sceneReady}
              onCoinSlotClick={onCoinSlotClick}
              onKnobTurn={onKnobTurn}
              onCardClick={onCardClick}
              isHigh={isHigh}
            />

            {/* Simple floor disc under machine stand */}
            <mesh position={[0, -2.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={isHigh}>
              <circleGeometry args={[5.5, 32]} />
              <meshStandardMaterial color="#1f0d10" roughness={0.85} metalness={0.15} />
            </mesh>
            <mesh position={[0, -2.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[2.15, 2.28, 40]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.35} />
            </mesh>
          </Suspense>

          <OrbitControls
            target={[0, 0.28, 0]}
            enablePan={false}
            minDistance={3.2}
            maxDistance={8.8}
            minPolarAngle={Math.PI * 0.2}
            maxPolarAngle={Math.PI * 0.56}
            minAzimuthAngle={-Math.PI * 0.42}
            maxAzimuthAngle={Math.PI * 0.42}
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
});
