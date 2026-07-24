import { useRef, useMemo, useState, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Stars, Html, Environment } from '@react-three/drei';
import * as THREE from 'three';
import type { Seat, Amenity, StageInfo } from '@/types/database';

export type VenueMode = 'view' | 'seats' | 'wayfinding';

interface VenueSceneProps {
  seats: Seat[];
  amenities: Amenity[];
  stages: StageInfo[];
  mode: VenueMode;
  selectedSeatId: string | null;
  cartSeatIds: Set<string>;
  layerFilters: Set<string>;
  accessibilityMode: boolean;
  crowdDensity: boolean;
  activeStageId: string | null;
  wayfindingTarget: Amenity | null;
  userSeat: Seat | null;
  onSelectSeat: (seat: Seat) => void;
}

// ---- Stage ----
function Stage({ stages, activeStageId }: { stages: StageInfo[]; activeStageId: string | null }) {
  const groupRef = useRef<THREE.Group>(null);
  const lightsRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = clock.getElapsedTime() * 0.05;
    }
    if (lightsRef.current) {
      lightsRef.current.children.forEach((child, i) => {
        const m = child as THREE.Mesh;
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.4 + Math.sin(clock.getElapsedTime() * 2 + i) * 0.2;
      });
    }
  });

  const stagePositions: [number, number, number][] = [
    [0, 0, -5],      // Main stage (center back)
    [-18, 0, 8],     // DJ dome (left)
    [18, 0, 8],      // Acoustic grove (right)
  ];

  return (
    <group>
      {/* Main stage platform */}
      <group ref={groupRef} position={[0, 0.5, -5]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[24, 1.5, 10]} />
          <meshStandardMaterial color="#1a1a22" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* Stage edge glow */}
        <mesh position={[0, 0.76, 5]}>
          <boxGeometry args={[24.2, 0.05, 0.2]} />
          <meshStandardMaterial color={stages[0]?.color ?? '#7C3AED'} emissive={stages[0]?.color ?? '#7C3AED'} emissiveIntensity={2} />
        </mesh>
        {/* LED wall backdrop */}
        <mesh position={[0, 6, -4.8]}>
          <boxGeometry args={[22, 9, 0.3]} />
          <meshStandardMaterial
            color="#0A0A0C"
            emissive={activeStageId === stages[0]?.id ? stages[0]?.color : '#3a3a45'}
            emissiveIntensity={activeStageId === stages[0]?.id ? 1.5 : 0.3}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Volumetric light beams for active stages */}
      <group ref={lightsRef}>
        {stages.map((stage, i) => {
          const pos = stagePositions[i];
          const isActive = activeStageId === stage.id;
          if (!isActive) return null;
          return (
            <mesh key={stage.id} position={[pos[0], 30, pos[2]]}>
              <coneGeometry args={[6, 60, 16, 1, true]} />
              <meshBasicMaterial
                color={stage.color}
                transparent
                opacity={0.15}
                side={THREE.DoubleSide}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          );
        })}
      </group>

      {/* Spotlights from stage */}
      {stages.map((stage, i) => {
        const pos = stagePositions[i];
        const isActive = activeStageId === stage.id;
        return (
          <spotLight
            key={stage.id}
            position={[pos[0], 12, pos[2] - 2]}
            target-position={[pos[0], 0, pos[2] + 5]}
            angle={0.6}
            penumbra={0.5}
            intensity={isActive ? 3 : 1}
            color={stage.color}
            distance={40}
          />
        );
      })}

      {/* Secondary stage platforms */}
      {stages.slice(1).map((stage, i) => {
        const pos = stagePositions[i + 1];
        return (
          <group key={stage.id} position={pos}>
            <mesh receiveShadow castShadow position={[0, 0.3, 0]}>
              <cylinderGeometry args={[5, 5.5, 0.8, 24]} />
              <meshStandardMaterial color="#16161B" metalness={0.5} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <torusGeometry args={[5, 0.08, 8, 32]} />
              <meshStandardMaterial color={stage.color} emissive={stage.color} emissiveIntensity={activeStageId === stage.id ? 2 : 0.5} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// ---- Seat instanced mesh ----
const SEAT_COLORS: Record<string, string> = {
  available: '#10B981',
  reserved: '#F59E0B',
  sold_out: '#4B5563',
  vip: '#3B82F6',
};

function SeatField({
  seats,
  selectedSeatId,
  cartSeatIds,
  accessibilityMode,
  onSelectSeat,
}: {
  seats: Seat[];
  selectedSeatId: string | null;
  cartSeatIds: Set<string>;
  accessibilityMode: boolean;
  onSelectSeat: (seat: Seat) => void;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const [hovered, setHovered] = useState<number | null>(null);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const accessibleSeats = useMemo(() => {
    if (!accessibilityMode) return new Set<string>();
    return new Set(seats.filter((s) => s.accessible).map((s) => s.id));
  }, [seats, accessibilityMode]);

  useEffect(() => {
    if (!meshRef.current) return;
    const mesh = meshRef.current;
    seats.forEach((seat, i) => {
      dummy.position.set(seat.x, seat.y, seat.z);
      dummy.scale.setScalar(0.85);
      dummy.rotation.y = 0;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      let color = SEAT_COLORS[seat.status] ?? SEAT_COLORS.available;
      if (seat.tier === 'vip') color = SEAT_COLORS.vip;
      if (cartSeatIds.has(seat.id)) color = SEAT_COLORS.reserved;
      if (seat.status === 'sold_out') color = SEAT_COLORS.sold_out;
      if (accessibleSeats.has(seat.id)) color = '#06B6D4';
      if (seat.id === selectedSeatId) color = '#FFFFFF';
      if (hovered === i && seat.status !== 'sold_out') color = '#FFFFFF';

      colorObj.set(color);
      if (seat.status === 'sold_out') {
        colorObj.multiplyScalar(0.4);
      }
      mesh.setColorAt(i, colorObj);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seats, selectedSeatId, cartSeatIds, accessibleSeats, hovered, dummy, colorObj]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const idx = e.instanceId;
    if (idx === undefined) return;
    const seat = seats[idx];
    if (!seat || seat.status === 'sold_out') return;
    onSelectSeat(seat);
  };

  const handleHover = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const idx = e.instanceId;
    if (idx === undefined) return;
    const seat = seats[idx];
    if (seat && seat.status !== 'sold_out') {
      setHovered(idx);
      document.body.style.cursor = 'pointer';
    }
  };

  const handleHoverEnd = () => {
    setHovered(null);
    document.body.style.cursor = 'auto';
  };

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, seats.length]}
      onClick={handleClick}
      onPointerMove={handleHover}
      onPointerOut={handleHoverEnd}
    >
      <boxGeometry args={[1.5, 0.6, 1.5]} />
      <meshStandardMaterial vertexColors transparent opacity={0.9} emissiveIntensity={0.3} />
    </instancedMesh>
  );
}

// ---- Amenity markers ----
const AMENITY_COLORS: Record<string, string> = {
  food: '#F59E0B',
  restroom: '#06B6D4',
  merch: '#7C3AED',
  medical: '#EF4444',
  parking: '#3B82F6',
  exit: '#10B981',
};

function AmenityMarkers({
  amenities,
  layerFilters,
  wayfindingTarget,
}: {
  amenities: Amenity[];
  layerFilters: Set<string>;
  wayfindingTarget: Amenity | null;
}) {
  const filtered = amenities.filter((a) => layerFilters.has(a.type));

  return (
    <group>
      {filtered.map((a) => (
        <group key={a.id} position={[a.x, a.y, a.z]}>
          <FloatingMarker
            color={AMENITY_COLORS[a.type] ?? '#FFFFFF'}
            isTarget={wayfindingTarget?.id === a.id}
            label={a.name}
          />
        </group>
      ))}
    </group>
  );
}

function FloatingMarker({ color, isTarget, label }: { color: string; isTarget: boolean; label: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = Math.sin(clock.getElapsedTime() * 2) * 0.3;
      ref.current.rotation.y = clock.getElapsedTime() * 1.5;
    }
  });

  return (
    <group>
      <mesh ref={ref}>
        <octahedronGeometry args={[isTarget ? 1.2 : 0.7, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isTarget ? 2 : 1}
          metalness={0.5}
          roughness={0.3}
        />
      </mesh>
      {/* Glow ring on ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]}>
        <ringGeometry args={[1, isTarget ? 2.5 : 1.5, 24]} />
        <meshBasicMaterial color={color} transparent opacity={isTarget ? 0.4 : 0.2} side={THREE.DoubleSide} />
      </mesh>
      {isTarget && (
        <Html distanceFactor={15} position={[0, 2, 0]} center>
          <div className="px-3 py-1.5 rounded-lg bg-obsidian-800/90 border border-white/20 backdrop-blur-md whitespace-nowrap text-xs font-medium text-white">
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}

// ---- Wayfinding path ----
function WayfindingPath({ from, to }: { from: THREE.Vector3; to: THREE.Vector3 }) {
  const lineRef = useRef<THREE.Line>(null);
  const points = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = THREE.MathUtils.lerp(from.x, to.x, t);
      const z = THREE.MathUtils.lerp(from.z, to.z, t);
      const arc = Math.sin(t * Math.PI) * 3;
      pts.push(new THREE.Vector3(x, 1.5 + arc, z));
    }
    return pts;
  }, [from, to]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    return geo;
  }, [points]);

  useFrame(({ clock }) => {
    if (lineRef.current) {
      const mat = lineRef.current.material as THREE.LineDashedMaterial;
      mat.opacity = 0.5 + Math.sin(clock.getElapsedTime() * 3) * 0.3;
    }
  });

  return (
    // @ts-expect-error three line material
    <line ref={lineRef} geometry={geometry}>
      <lineDashedMaterial color="#06B6D4" dashSize={0.8} gapSize={0.5} linewidth={3} />
    </line>
  );
}

// ---- Crowd density heatmap ----
function CrowdDensityOverlay() {
  const tiles = useMemo(() => {
    const result: { pos: [number, number, number]; color: string; scale: number }[] = [];
    // Concourse areas between sections
    const zones = [
      { x: 0, z: 25, intensity: 0.8 },
      { x: -15, z: 30, intensity: 0.5 },
      { x: 15, z: 30, intensity: 0.6 },
      { x: 0, z: 45, intensity: 0.9 },
      { x: -20, z: 50, intensity: 0.4 },
      { x: 20, z: 50, intensity: 0.7 },
      { x: 0, z: 12, intensity: 0.3 },
      { x: -10, z: 55, intensity: 0.6 },
      { x: 10, z: 55, intensity: 0.5 },
    ];
    zones.forEach((z) => {
      const color = z.intensity < 0.4 ? '#10B981' : z.intensity < 0.7 ? '#F59E0B' : '#EF4444';
      result.push({ pos: [z.x, 0.1, z.z], color, scale: 6 + z.intensity * 4 });
    });
    return result;
  }, []);

  return (
    <group>
      {tiles.map((t, i) => (
        <mesh key={i} position={t.pos} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[t.scale, t.scale]} />
          <meshBasicMaterial color={t.color} transparent opacity={0.25} />
        </mesh>
      ))}
    </group>
  );
}

// ---- Stadium bowl structure ----
function StadiumStructure() {
  return (
    <group>
      {/* Ground / field */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 20]} receiveShadow>
        <circleGeometry args={[35, 64]} />
        <meshStandardMaterial color="#0D0D11" metalness={0.3} roughness={0.7} />
      </mesh>

      {/* Bowl walls (curved seating tiers implied by seats) */}
      {/* Front barrier */}
      <mesh position={[0, 0.5, 1.5]}>
        <boxGeometry args={[55, 1, 0.3]} />
        <meshStandardMaterial color="#16161B" metalness={0.4} roughness={0.6} />
      </mesh>

      {/* Side barriers */}
      <mesh position={[-27, 1, 30]}>
        <boxGeometry args={[0.3, 2, 60]} />
        <meshStandardMaterial color="#16161B" metalness={0.4} roughness={0.6} />
      </mesh>
      <mesh position={[27, 1, 30]}>
        <boxGeometry args={[0.3, 2, 60]} />
        <meshStandardMaterial color="#16161B" metalness={0.4} roughness={0.6} />
      </mesh>

      {/* Back barrier */}
      <mesh position={[0, 3, 62]}>
        <boxGeometry args={[60, 6, 0.3]} />
        <meshStandardMaterial color="#12121A" metalness={0.3} roughness={0.7} />
      </mesh>

      {/* Stage front barrier */}
      <mesh position={[0, 0.5, -10.5]}>
        <boxGeometry args={[26, 1.5, 0.3]} />
        <meshStandardMaterial color="#16161B" emissive="#7C3AED" emissiveIntensity={0.3} metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Concourse floor strip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 55]}>
        <planeGeometry args={[50, 14]} />
        <meshStandardMaterial color="#0F0F14" metalness={0.2} roughness={0.8} />
      </mesh>
    </group>
  );
}

// ---- Walk mode camera controller ----
function CameraController({ mode, userSeat }: { mode: VenueMode; userSeat: Seat | null }) {
  const { camera } = useThree();
  const targetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 15, 45));
  const lookRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 5, 0));

  useEffect(() => {
    if (mode === 'seats' && userSeat) {
      targetRef.current.set(userSeat.x, userSeat.y + 3, userSeat.z + 8);
      lookRef.current.set(userSeat.x, userSeat.y, userSeat.z);
    } else if (mode === 'view') {
      targetRef.current.set(0, 20, 55);
      lookRef.current.set(0, 3, 0);
    }
  }, [mode, userSeat]);

  useFrame(() => {
    camera.position.lerp(targetRef.current, 0.04);
    camera.lookAt(lookRef.current);
  });

  return null;
}

// ---- Main scene ----
export function VenueScene(props: VenueSceneProps) {
  const {
    seats,
    amenities,
    stages,
    mode,
    selectedSeatId,
    cartSeatIds,
    layerFilters,
    accessibilityMode,
    crowdDensity,
    activeStageId,
    wayfindingTarget,
    userSeat,
    onSelectSeat,
  } = props;

  const userSeatPos = userSeat
    ? new THREE.Vector3(userSeat.x, userSeat.y, userSeat.z)
    : new THREE.Vector3(0, 0, 30);
  const targetPos = wayfindingTarget
    ? new THREE.Vector3(wayfindingTarget.x, wayfindingTarget.y, wayfindingTarget.z)
    : null;

  return (
    <Canvas
      shadows
      camera={{ position: [0, 25, 60], fov: 55 }}
      gl={{ antialias: true, alpha: false }}
      dpr={[1, 2]}
    >
      <color attach="background" args={['#08080A']} />
      <fog attach="fog" args={['#08080A', 60, 120]} />

      <ambientLight intensity={0.15} />
      <hemisphereLight args={['#7C3AED', '#0A0A0C', 0.3]} />
      <directionalLight position={[20, 40, 20]} intensity={0.3} castShadow />

      <Suspense fallback={null}>
        <Stars radius={100} depth={50} count={2000} factor={4} fade speed={1} />
        <Environment preset="night" />

        <StadiumStructure />
        <Stage stages={stages} activeStageId={activeStageId} />
        <SeatField
          seats={seats}
          selectedSeatId={selectedSeatId}
          cartSeatIds={cartSeatIds}
          accessibilityMode={accessibilityMode}
          onSelectSeat={onSelectSeat}
        />
        <AmenityMarkers
          amenities={amenities}
          layerFilters={layerFilters}
          wayfindingTarget={wayfindingTarget}
        />
        {crowdDensity && <CrowdDensityOverlay />}
        {targetPos && <WayfindingPath from={userSeatPos} to={targetPos} />}

        <CameraController mode={mode} userSeat={userSeat} />
      </Suspense>

      <OrbitControls
        enablePan={false}
        minDistance={15}
        maxDistance={90}
        maxPolarAngle={Math.PI / 2.1}
        minPolarAngle={Math.PI / 6}
        target={[0, 5, 20]}
        enabled={mode === 'view' || mode === 'seats'}
      />
    </Canvas>
  );
}
