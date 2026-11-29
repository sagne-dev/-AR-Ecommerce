"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group } from "three";
import {
  SCENE_CAMERA_FOV_DEG,
  SCENE_CAMERA_Z,
} from "@/features/ar-try-on/calculations/coordinateMapping";
import { smoothGarmentTransform } from "@/features/ar-try-on/calculations/smoothing";
import {
  INITIAL_GARMENT_TRANSFORM,
  type GarmentTransform,
} from "@/features/ar-try-on/types/ar";

interface PlaceholderGarmentMeshProps {
  transformRef: React.MutableRefObject<GarmentTransform>;
  garmentColor: string;
}

function PlaceholderGarmentMesh({
  transformRef,
  garmentColor,
}: PlaceholderGarmentMeshProps) {
  const groupRef = useRef<Group | null>(null);
  const smoothedRef = useRef<GarmentTransform>({
    ...INITIAL_GARMENT_TRANSFORM,
  });

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;

    const smoothed = smoothGarmentTransform(
      smoothedRef.current,
      transformRef.current,
      0.28,
    );

    group.visible = smoothed.visible;
    if (!smoothed.visible) return;

    group.position.set(
      smoothed.position[0],
      smoothed.position[1],
      smoothed.position[2],
    );
    group.scale.set(smoothed.scale[0], smoothed.scale[1], smoothed.scale[2]);
    group.rotation.set(0, 0, smoothed.rotationZ);
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Temporary upper-body torso silhouette placeholder */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.92, 1.0, 0.38]} />
        <meshStandardMaterial
          color={garmentColor}
          transparent
          opacity={0.72}
          roughness={0.65}
          metalness={0.05}
        />
      </mesh>

      {/* Left & right shoulder/sleeve caps */}
      <mesh position={[-0.56, 0.22, 0]} rotation={[0, 0, 0.22]}>
        <boxGeometry args={[0.24, 0.56, 0.32]} />
        <meshStandardMaterial
          color={garmentColor}
          transparent
          opacity={0.68}
          roughness={0.65}
        />
      </mesh>
      <mesh position={[0.56, 0.22, 0]} rotation={[0, 0, -0.22]}>
        <boxGeometry args={[0.24, 0.56, 0.32]} />
        <meshStandardMaterial
          color={garmentColor}
          transparent
          opacity={0.68}
          roughness={0.65}
        />
      </mesh>

      {/* Subtle wireframe outline to clearly identify placeholder geometry */}
      <mesh position={[0, 0, 0.01]}>
        <boxGeometry args={[0.93, 1.01, 0.39]} />
        <meshBasicMaterial color="#18181B" wireframe transparent opacity={0.28} />
      </mesh>
    </group>
  );
}

export interface ARGarmentSceneProps {
  transformRef: React.MutableRefObject<GarmentTransform>;
  garmentColor: string;
}

export function ARGarmentScene({
  transformRef,
  garmentColor,
}: ARGarmentSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    return () => {
      // Ensure canvas context cleanup reference is released on unmount
      if (container) {
        container.innerHTML = "";
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0"
      aria-hidden="true"
    >
      <Canvas
        camera={{
          position: [0, 0, SCENE_CAMERA_Z],
          fov: SCENE_CAMERA_FOV_DEG,
          near: 0.1,
          far: 100,
        }}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        dpr={[1, 2]}
      >
        <ambientLight intensity={1.1} />
        <directionalLight position={[2, 4, 5]} intensity={1.2} />
        <PlaceholderGarmentMesh
          transformRef={transformRef}
          garmentColor={garmentColor}
        />
      </Canvas>
    </div>
  );
}
