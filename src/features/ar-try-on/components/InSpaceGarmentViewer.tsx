"use client";

import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { GarmentStyle } from "@/features/ar-try-on/models/garmentCalibration";
import {
  disposeObject3D,
  loadGarmentModel,
  type LoadedGarmentRig,
} from "@/features/ar-try-on/models/garmentLoader";
import { createGarmentFabricTexture } from "@/features/ar-try-on/models/garmentTextures";

interface InSpaceGarmentMeshProps {
  garmentColor: string;
  garmentStyle: GarmentStyle;
  scale: number;
  modelUrl?: string;
}

function InSpaceGarmentMesh({
  garmentColor,
  garmentStyle,
  scale,
  modelUrl,
}: InSpaceGarmentMeshProps) {
  const [loadedRig, setLoadedRig] = useState<LoadedGarmentRig | null>(null);
  const fabricTexture = useMemo(
    () => createGarmentFabricTexture(garmentColor, garmentStyle),
    [garmentColor, garmentStyle],
  );

  useEffect(() => {
    return () => {
      fabricTexture?.dispose();
    };
  }, [fabricTexture]);

  useEffect(() => {
    let active = true;
    let currentScene: LoadedGarmentRig | null = null;

    if (!modelUrl) return;

    void loadGarmentModel(modelUrl).then((rig) => {
      if (!active) {
        disposeObject3D(rig?.scene ?? null);
        return;
      }
      currentScene = rig;
      setLoadedRig(rig);
    });

    return () => {
      active = false;
      setLoadedRig(null);
      disposeObject3D(currentScene?.scene ?? null);
    };
  }, [modelUrl]);

  const isOpenFront =
    garmentStyle === "blazer" ||
    garmentStyle === "jacket" ||
    garmentStyle === "overcoat";

  return (
    <group scale={scale} position={[0, 0.15, 0]}>
      {loadedRig ? (
        <primitive object={loadedRig.scene} />
      ) : (
        <group>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.42, 0.37, 0.52, 24]} />
            <meshStandardMaterial
              map={fabricTexture}
              roughness={0.72}
              metalness={0.04}
            />
          </mesh>
          <mesh position={[0, -0.24, 0]}>
            <cylinderGeometry args={[0.37, 0.4, 0.44, 24]} />
            <meshStandardMaterial
              map={fabricTexture}
              roughness={0.72}
              metalness={0.04}
            />
          </mesh>
          <mesh position={[0, 0.39, 0]} scale={[1.02, 0.18, 0.62]}>
            <sphereGeometry args={[0.44, 20, 14]} />
            <meshStandardMaterial color={garmentColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.43, 0.05]} rotation={[0.45, 0, 0]}>
            <torusGeometry args={[0.15, 0.035, 10, 24]} />
            <meshStandardMaterial color="#27272A" roughness={0.6} />
          </mesh>
          {isOpenFront && (
            <mesh position={[0, -0.02, 0.24]}>
              <boxGeometry args={[0.045, 0.86, 0.03]} />
              <meshStandardMaterial color="#18181B" roughness={0.5} />
            </mesh>
          )}
          <group position={[0.41, 0.36, 0]} rotation={[0, 0, 0.2]}>
            <mesh position={[0, -0.27, 0]}>
              <cylinderGeometry args={[0.125, 0.095, 0.54, 16]} />
              <meshStandardMaterial color={garmentColor} roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.54, 0]}>
              <cylinderGeometry args={[0.098, 0.092, 0.06, 16]} />
              <meshStandardMaterial color="#27272A" roughness={0.7} />
            </mesh>
          </group>
          <group position={[-0.41, 0.36, 0]} rotation={[0, 0, -0.2]}>
            <mesh position={[0, -0.27, 0]}>
              <cylinderGeometry args={[0.125, 0.095, 0.54, 16]} />
              <meshStandardMaterial color={garmentColor} roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.54, 0]}>
              <cylinderGeometry args={[0.098, 0.092, 0.06, 16]} />
              <meshStandardMaterial color="#27272A" roughness={0.7} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}

export interface InSpaceGarmentViewerProps {
  garmentColor: string;
  garmentStyle: GarmentStyle;
  modelUrl?: string;
}

export function InSpaceGarmentViewer({
  garmentColor,
  garmentStyle,
  modelUrl,
}: InSpaceGarmentViewerProps) {
  const [scale, setScale] = useState(1.25);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  function handleResetView() {
    setScale(1.25);
    controlsRef.current?.reset();
  }

  return (
    <div className="relative h-full w-full bg-gradient-to-b from-zinc-50 to-zinc-200/70">
      <div className="pointer-events-none absolute inset-x-4 top-4 z-10 flex items-center justify-between gap-2">
        <span className="rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-medium text-zinc-900 shadow-xs backdrop-blur-sm">
          3D In-Space Preview &bull; Drag to rotate
        </span>
        <span className="rounded-full bg-zinc-900/85 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm">
          {modelUrl ? "GLB Model" : "Procedural 3D Garment"}
        </span>
      </div>

      <Canvas camera={{ position: [0, 0.2, 3.2], fov: 42 }} dpr={[1, 2]}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[3, 5, 4]} intensity={1.3} />
        <directionalLight position={[-3, 2, -2]} intensity={0.5} />

        <InSpaceGarmentMesh
          garmentColor={garmentColor}
          garmentStyle={garmentStyle}
          scale={scale}
          modelUrl={modelUrl}
        />

        <ContactShadows
          position={[0, -0.9, 0]}
          opacity={0.32}
          scale={5}
          blur={2.4}
          far={2}
        />

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          minDistance={1.8}
          maxDistance={5.5}
          minPolarAngle={Math.PI / 5}
          maxPolarAngle={Math.PI / 1.7}
        />
      </Canvas>

      <div className="absolute inset-x-4 bottom-4 z-10 flex items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white/95 p-3.5 shadow-sm backdrop-blur-sm">
        <div className="flex flex-1 items-center gap-3">
          <label
            htmlFor="in-space-scale"
            className="whitespace-nowrap text-[11px] font-medium text-zinc-700"
          >
            3D Scale ({scale.toFixed(2)}x)
          </label>
          <input
            id="in-space-scale"
            type="range"
            min={0.8}
            max={1.8}
            step={0.05}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="w-full accent-zinc-900"
          />
        </div>
        <button
          type="button"
          onClick={handleResetView}
          className="rounded-full border border-zinc-900 bg-white px-4 py-1.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-100"
        >
          Reset View
        </button>
      </div>
    </div>
  );
}
