import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { formatCurrency } from '../../utils/formatters';

const STATUS_COLORS = {
  Available: '#10b981', // Green
  'Partially Occupied': '#3b82f6', // Blue
  Full: '#ef4444', // Red
  Maintenance: '#f59e0b', // Orange
  Restricted: '#64748b', // Slate for non-owned rooms in customer view
};

// Generates a crisp offscreen canvas texture for each room's nameplate & monthly fee
const useRoomPlaqueTexture = (roomNumber, feeText, accentColor, isMyRoom) => {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 112;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = isMyRoom ? '#064e3b' : '#0f172a';
    ctx.beginPath();
    ctx.roundRect(4, 4, 248, 104, 16);
    ctx.fill();

    ctx.lineWidth = 4;
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`RM ${roomNumber}`, 128, 48);

    ctx.fillStyle = accentColor;
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.fillText(feeText, 128, 86);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, [roomNumber, feeText, accentColor, isMyRoom]);
};

const RoomUnit = ({
  room,
  position,
  isSelected,
  isDimmed,
  isCustomerView,
  onSelect,
}) => {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef();

  const isRestricted = isCustomerView && !room.isMyRoom;
  const color = room.isMyRoom
    ? '#10b981'
    : STATUS_COLORS[room.status] || '#64748b';

  const feeText = isRestricted
    ? room.roomType
    : `${formatCurrency(room.monthlyFee)}/mo`;

  const plaqueTexture = useRoomPlaqueTexture(
    room.roomNumber,
    feeText,
    color,
    Boolean(room.isMyRoom)
  );

  useEffect(() => {
    return () => plaqueTexture.dispose();
  }, [plaqueTexture]);

  useEffect(() => {
    if (hovered && !isRestricted) {
      document.body.style.cursor = 'pointer';
    }
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, isRestricted]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const targetScale = isSelected ? 1.04 : hovered && !isRestricted ? 1.02 : 1;
    groupRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      Math.min(1, delta * 10)
    );
  });

  const width = 3.2;
  const height = 2.1;
  const depth = 3.0;
  const opacity = isDimmed ? 0.16 : isRestricted ? 0.35 : 0.92;

  const capacity = room.capacity || 1;
  const occupiedBeds = room.occupiedBeds || 0;

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        if (!isRestricted) onSelect(room);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (!isRestricted) setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Room Floor Pad */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[width, 0.14, depth]} />
        <meshStandardMaterial
          color={isSelected ? '#e0e7ff' : '#cbd5e1'}
          transparent={isDimmed}
          opacity={opacity}
          roughness={0.6}
        />
      </mesh>

      {/* Cutaway Back & Side Walls */}
      <mesh position={[0, height / 2, -depth / 2 + 0.07]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.14]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={isDimmed ? 0.14 : isRestricted ? 0.32 : 0.78}
          roughness={0.35}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[-width / 2 + 0.07, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, height, depth]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={isDimmed ? 0.12 : isRestricted ? 0.28 : 0.65}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[width / 2 - 0.07, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, height, depth]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={isDimmed ? 0.12 : isRestricted ? 0.28 : 0.65}
          roughness={0.35}
        />
      </mesh>

      {/* Low Cutaway Front Curb & Glass Window Strip */}
      <mesh position={[0, 0.35, depth / 2 - 0.06]} castShadow>
        <boxGeometry args={[width, 0.55, 0.1]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={isDimmed ? 0.14 : isRestricted ? 0.3 : 0.85}
          roughness={0.3}
        />
      </mesh>

      {/* Selection / Hover Glow Outline Rim */}
      {(isSelected || (hovered && !isRestricted) || room.isMyRoom) && (
        <mesh position={[0, 0.18, 0]}>
          <boxGeometry args={[width + 0.16, 0.08, depth + 0.16]} />
          <meshStandardMaterial
            color={isSelected ? '#6366f1' : color}
            emissive={isSelected ? '#6366f1' : color}
            emissiveIntensity={0.85}
          />
        </mesh>
      )}

      {/* Interior Beds Visualization (Cutaway Interior) */}
      {!isRestricted &&
        !isDimmed &&
        Array.from({ length: Math.min(capacity, 4) }).map((_, bIdx) => {
          const cols = capacity <= 2 ? capacity : 2;
          const row = Math.floor(bIdx / 2);
          const col = bIdx % 2;
          const xOffset =
            cols === 1 ? -0.6 : col === 0 ? -0.78 : 0.78;
          const zOffset = capacity <= 2 ? -0.25 : row === 0 ? -0.68 : 0.55;
          const isOccupiedBed = bIdx < occupiedBeds;

          return (
            <group key={bIdx} position={[xOffset, 0.25, zOffset]}>
              {/* Bed frame */}
              <mesh castShadow>
                <boxGeometry args={[0.92, 0.18, 0.68]} />
                <meshStandardMaterial color="#475569" roughness={0.6} />
              </mesh>
              {/* Mattress / Bedding */}
              <mesh position={[0, 0.12, 0]} castShadow>
                <boxGeometry args={[0.84, 0.1, 0.6]} />
                <meshStandardMaterial
                  color={isOccupiedBed ? '#4f46e5' : '#f8fafc'}
                  roughness={0.5}
                />
              </mesh>
              {/* Pillow */}
              <mesh position={[-0.26, 0.19, 0]} castShadow>
                <boxGeometry args={[0.2, 0.07, 0.4]} />
                <meshStandardMaterial color="#e2e8f0" />
              </mesh>
            </group>
          );
        })}

      {/* Room Number & Fee Plaque on Front Header */}
      <mesh position={[0, height - 0.18, depth / 2 + 0.02]}>
        <planeGeometry args={[1.95, 0.84]} />
        <meshBasicMaterial map={plaqueTexture} transparent opacity={isDimmed ? 0.2 : 1} />
      </mesh>

      {/* Hover Tooltip */}
      {hovered && !isRestricted && !isDimmed && (
        <Html position={[0, height + 0.55, 0]} center distanceFactor={14}>
          <div className="pointer-events-none whitespace-nowrap rounded-xl border border-slate-700 bg-slate-900/95 px-3 py-1.5 text-xs text-white shadow-xl backdrop-blur">
            <p className="font-bold">
              Room {room.roomNumber} • {room.roomType}
            </p>
            <p className="text-[11px] text-emerald-400">
              {formatCurrency(room.monthlyFee)}/mo • {room.occupiedBeds}/{room.capacity} beds
            </p>
          </div>
        </Html>
      )}
    </group>
  );
};

const FloorLevel = ({
  floorNumber,
  floorIndex,
  rooms,
  selectedFloor,
  exploded,
  selectedRoomId,
  isCustomerView,
  onSelectRoom,
}) => {
  const groupRef = useRef();
  const isDimmed = selectedFloor !== 'all' && Number(selectedFloor) !== floorNumber;
  const baseSpacing = exploded ? 4.3 : 2.75;
  const targetY = floorIndex * baseSpacing + 0.25;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetY,
      Math.min(1, delta * 6)
    );
  });

  const cols = Math.max(2, Math.min(4, rooms.length));
  const rows = Math.ceil(rooms.length / cols);
  const slabWidth = cols * 3.8 + 1.6;
  const slabDepth = rows * 3.8 + 1.8;

  return (
    <group ref={groupRef} position={[0, targetY, 0]}>
      {/* Main Architectural Floor Slab */}
      <mesh position={[0, -0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[slabWidth, 0.18, slabDepth]} />
        <meshStandardMaterial
          color={isDimmed ? '#94a3b8' : '#334155'}
          transparent={isDimmed}
          opacity={isDimmed ? 0.18 : 1}
          roughness={0.7}
        />
      </mesh>

      {/* Glass Balcony Guardrail along front */}
      <mesh position={[0, 0.35, slabDepth / 2 - 0.05]}>
        <boxGeometry args={[slabWidth - 0.4, 0.55, 0.05]} />
        <meshStandardMaterial
          color="#38bdf8"
          transparent
          opacity={isDimmed ? 0.08 : 0.28}
          roughness={0.1}
          metalness={0.4}
        />
      </mesh>

      {/* Corner Structural Pillars */}
      {[
        [-slabWidth / 2 + 0.18, -slabDepth / 2 + 0.18],
        [slabWidth / 2 - 0.18, -slabDepth / 2 + 0.18],
        [-slabWidth / 2 + 0.18, slabDepth / 2 - 0.18],
        [slabWidth / 2 - 0.18, slabDepth / 2 - 0.18],
      ].map(([px, pz], idx) => (
        <mesh key={idx} position={[px, 1.2, pz]} castShadow>
          <boxGeometry args={[0.24, 2.55, 0.24]} />
          <meshStandardMaterial
            color="#475569"
            transparent={isDimmed}
            opacity={isDimmed ? 0.15 : 1}
          />
        </mesh>
      ))}

      {/* Rooms arranged on this floor */}
      {rooms.map((room, rIdx) => {
        const col = rIdx % cols;
        const row = Math.floor(rIdx / cols);
        const x = (col - (cols - 1) / 2) * 3.8;
        const z = (row - (rows - 1) / 2) * 3.8;

        return (
          <RoomUnit
            key={room._id}
            room={room}
            position={[x, 0.02, z]}
            isSelected={selectedRoomId === room._id}
            isDimmed={isDimmed}
            isCustomerView={isCustomerView}
            onSelect={onSelectRoom}
          />
        );
      })}
    </group>
  );
};

const CameraRig = ({ preset, controlsRef }) => {
  const { camera } = useThree();

  useEffect(() => {
    const presets = {
      isometric: { pos: [14, 11, 15], target: [0, 3.2, 0] },
      front: { pos: [0, 5.5, 19], target: [0, 3.2, 0] },
      top: { pos: [0.1, 22, 4], target: [0, 2, 0] },
    };
    const cfg = presets[preset] || presets.isometric;
    camera.position.set(...cfg.pos);
    if (controlsRef.current) {
      controlsRef.current.target.set(...cfg.target);
      controlsRef.current.update();
    }
  }, [preset, camera, controlsRef]);

  return null;
};

export const PGBuildingCanvas = ({
  rooms,
  selectedFloor,
  exploded,
  selectedRoomId,
  onSelectRoom,
  isCustomerView = false,
  cameraPreset = 'isometric',
  isDark = false,
}) => {
  const controlsRef = useRef();

  const floors = useMemo(() => {
    const map = new Map();
    for (const r of rooms) {
      if (!map.has(r.floorNumber)) map.set(r.floorNumber, []);
      map.get(r.floorNumber).push(r);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([floorNumber, floorRooms]) => ({ floorNumber, rooms: floorRooms }));
  }, [rooms]);

  const maxFloorRooms = useMemo(
    () => Math.max(2, ...floors.map((f) => f.rooms.length)),
    [floors]
  );
  const baseWidth = Math.min(4, maxFloorRooms) * 3.8 + 3;

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [14, 11, 15], fov: 42, near: 0.1, far: 120 }}
      className="h-full w-full"
    >
      <color attach="background" args={[isDark ? '#020617' : '#eef2ff']} />
      <fog attach="fog" args={[isDark ? '#020617' : '#eef2ff', 28, 65]} />

      <ambientLight intensity={0.65} />
      <hemisphereLight args={['#ffffff', '#334155', 0.5]} />
      <directionalLight
        position={[14, 22, 12]}
        intensity={1.3}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />

      {/* Courtyard Ground & Architectural Plinth */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={isDark ? '#0f172a' : '#dbeafe'} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[baseWidth + 2.5, 0.18, 11]} />
        <meshStandardMaterial color="#1e293b" roughness={0.8} />
      </mesh>
      {/* Entrance Pathway */}
      <mesh position={[0, 0.08, 7.2]} receiveShadow>
        <boxGeometry args={[3.4, 0.08, 4.5]} />
        <meshStandardMaterial color="#64748b" roughness={0.85} />
      </mesh>

      {/* Multi-floor PG Structure */}
      {floors.map((floor, idx) => (
        <FloorLevel
          key={floor.floorNumber}
          floorNumber={floor.floorNumber}
          floorIndex={idx}
          rooms={floor.rooms}
          selectedFloor={selectedFloor}
          exploded={exploded}
          selectedRoomId={selectedRoomId}
          isCustomerView={isCustomerView}
          onSelectRoom={onSelectRoom}
        />
      ))}

      {/* Rooftop Terrace Cap (hidden when single floor isolated for clean cutaway) */}
      {floors.length > 0 && selectedFloor === 'all' && (
        <group
          position={[
            0,
            floors.length * (exploded ? 4.3 : 2.75) + 0.12,
            0,
          ]}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[baseWidth - 1.2, 0.16, 7.5]} />
            <meshStandardMaterial color="#1e293b" transparent opacity={0.45} />
          </mesh>
          {/* Rooftop Solar / Utility Unit */}
          <mesh position={[-2.2, 0.35, -1.2]} castShadow>
            <boxGeometry args={[2.4, 0.45, 1.4]} />
            <meshStandardMaterial color="#0284c7" metalness={0.5} roughness={0.2} />
          </mesh>
        </group>
      )}

      <CameraRig preset={cameraPreset} controlsRef={controlsRef} />
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={6}
        maxDistance={38}
        maxPolarAngle={Math.PI / 2 - 0.04}
      />
    </Canvas>
  );
};
