"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Euler, type Group, type Mesh } from "three";
import {
  SCENE_CAMERA_FOV_DEG,
  SCENE_CAMERA_Z,
} from "@/features/ar-try-on/calculations/coordinateMapping";
import { OneEuroTransformFilter } from "@/features/ar-try-on/calculations/oneEuroFilter";
import type { GarmentStyle } from "@/features/ar-try-on/models/garmentCalibration";
import {
  disposeObject3D,
  loadGarmentModel,
  type LoadedGarmentRig,
} from "@/features/ar-try-on/models/garmentLoader";
import { createGarmentFabricTexture } from "@/features/ar-try-on/models/garmentTextures";
import {
  INITIAL_GARMENT_TRANSFORM,
  type GarmentTransform,
  type PoseTelemetry,
} from "@/features/ar-try-on/types/ar";

interface ArticulatedGarmentMeshProps {
  transformRef: React.MutableRefObject<GarmentTransform>;
  telemetryRef?: React.MutableRefObject<PoseTelemetry>;
  garmentColor: string;
  garmentStyle: GarmentStyle;
  modelUrl?: string;
}

function ArticulatedGarmentMesh({
  transformRef,
  telemetryRef,
  garmentColor,
  garmentStyle,
  modelUrl,
}: ArticulatedGarmentMeshProps) {
  const rootGroupRef = useRef<Group | null>(null);
  const leftSleevePivotRef = useRef<Group | null>(null);
  const rightSleevePivotRef = useRef<Group | null>(null);
  const headOccluderRef = useRef<Mesh | null>(null);
  const leftArmOccluderRef = useRef<Mesh | null>(null);
  const rightArmOccluderRef = useRef<Mesh | null>(null);

  const [loadedRig, setLoadedRig] = useState<LoadedGarmentRig | null>(null);
  const loadedRigRef = useRef<LoadedGarmentRig | null>(null);

  const filterRef = useRef<OneEuroTransformFilter | null>(null);
  const smoothedRef = useRef<GarmentTransform>({
    ...INITIAL_GARMENT_TRANSFORM,
    position: [0, 0, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
  });
  const preallocatedEuler = useMemo(() => new Euler(0, 0, 0, "YXZ"), []);
  const fpsCounterRef = useRef({ frames: 0, lastSampleMs: 0 });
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
    filterRef.current = new OneEuroTransformFilter();
    return () => {
      filterRef.current?.reset();
    };
  }, []);

  useEffect(() => {
    let active = true;
    let currentScene: LoadedGarmentRig | null = null;

    if (!modelUrl) {
      return;
    }

    void loadGarmentModel(modelUrl).then((rig) => {
      if (!active) {
        disposeObject3D(rig?.scene ?? null);
        return;
      }
      currentScene = rig;
      loadedRigRef.current = rig;
      setLoadedRig(rig);
    });

    return () => {
      active = false;
      loadedRigRef.current = null;
      setLoadedRig(null);
      disposeObject3D(currentScene?.scene ?? null);
    };
  }, [modelUrl]);

  useFrame((state) => {
    const group = rootGroupRef.current;
    const filter = filterRef.current;
    if (!group || !filter) return;

    // Update render FPS telemetry every 500ms without React re-renders
    if (telemetryRef) {
      const nowMs = performance.now();
      const fpsState = fpsCounterRef.current;
      fpsState.frames += 1;
      if (fpsState.lastSampleMs === 0) {
        fpsState.lastSampleMs = nowMs;
      } else if (nowMs - fpsState.lastSampleMs >= 500) {
        telemetryRef.current.renderFps = Math.round(
          (fpsState.frames * 1000) / (nowMs - fpsState.lastSampleMs),
        );
        fpsState.frames = 0;
        fpsState.lastSampleMs = nowMs;
      }
    }

    const smoothed = filter.filterInPlace(
      transformRef.current,
      smoothedRef.current,
      state.clock.elapsedTime,
    );

    group.visible = smoothed.visible;

    // Update depth occluders (rendered before garment via renderOrder={0})
    if (headOccluderRef.current) {
      const ho = smoothed.headOccluder;
      headOccluderRef.current.visible = smoothed.visible && ho.visible;
      if (headOccluderRef.current.visible) {
        headOccluderRef.current.position.set(
          ho.position[0],
          ho.position[1],
          ho.position[2],
        );
        headOccluderRef.current.scale.setScalar(ho.radius);
      }
    }

    if (leftArmOccluderRef.current) {
      const ao = smoothed.leftArmOccluder;
      leftArmOccluderRef.current.visible = smoothed.visible && ao.visible;
      if (leftArmOccluderRef.current.visible) {
        leftArmOccluderRef.current.position.set(
          ao.position[0],
          ao.position[1],
          ao.position[2],
        );
        leftArmOccluderRef.current.rotation.set(0, 0, ao.rotationZ);
        leftArmOccluderRef.current.scale.set(ao.radius, ao.length, ao.radius);
      }
    }

    if (rightArmOccluderRef.current) {
      const ao = smoothed.rightArmOccluder;
      rightArmOccluderRef.current.visible = smoothed.visible && ao.visible;
      if (rightArmOccluderRef.current.visible) {
        rightArmOccluderRef.current.position.set(
          ao.position[0],
          ao.position[1],
          ao.position[2],
        );
        rightArmOccluderRef.current.rotation.set(0, 0, ao.rotationZ);
        rightArmOccluderRef.current.scale.set(ao.radius, ao.length, ao.radius);
      }
    }

    if (!smoothed.visible) return;

    group.position.set(
      smoothed.position[0],
      smoothed.position[1],
      smoothed.position[2],
    );
    group.scale.set(smoothed.scale[0], smoothed.scale[1], smoothed.scale[2]);
    preallocatedEuler.set(
      smoothed.rotation[0],
      smoothed.rotation[1],
      smoothed.rotation[2],
      "YXZ",
    );
    group.quaternion.setFromEuler(preallocatedEuler);

    const rig = loadedRigRef.current;
    if (rig) {
      if (rig.spineBone) {
        rig.spineBone.rotation.set(
          smoothed.rotation[0] * 0.5,
          smoothed.rotation[1] * 0.5,
          0,
        );
      }
      if (rig.leftUpperArmBone) {
        rig.leftUpperArmBone.rotation.z = smoothed.leftSleeveAngle;
      }
      if (rig.rightUpperArmBone) {
        rig.rightUpperArmBone.rotation.z = smoothed.rightSleeveAngle;
      }
    } else {
      if (leftSleevePivotRef.current) {
        leftSleevePivotRef.current.rotation.z = smoothed.leftSleeveAngle;
      }
      if (rightSleevePivotRef.current) {
        rightSleevePivotRef.current.rotation.z = smoothed.rightSleeveAngle;
      }
    }
  });

  const isOpenFront =
    garmentStyle === "blazer" ||
    garmentStyle === "jacket" ||
    garmentStyle === "overcoat";

  return (
    <>
      {/* Depth-only occluders (colorWrite=false, depthWrite=true, renderOrder=0) */}
      <mesh ref={headOccluderRef} renderOrder={0} visible={false}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial colorWrite={false} depthWrite />
      </mesh>
      <mesh ref={leftArmOccluderRef} renderOrder={0} visible={false}>
        <cylinderGeometry args={[1, 0.85, 1, 12]} />
        <meshBasicMaterial colorWrite={false} depthWrite />
      </mesh>
      <mesh ref={rightArmOccluderRef} renderOrder={0} visible={false}>
        <cylinderGeometry args={[1, 0.85, 1, 12]} />
        <meshBasicMaterial colorWrite={false} depthWrite />
      </mesh>

      {/* Articulated Garment Rig (renderOrder=1) */}
      <group ref={rootGroupRef} visible={false} renderOrder={1}>
        {loadedRig ? (
          <primitive object={loadedRig.scene} />
        ) : (
          <group>
            {/* Upper Chest */}
            <mesh position={[0, 0.16, 0]} renderOrder={1}>
              <cylinderGeometry args={[0.42, 0.37, 0.52, 24]} />
              <meshStandardMaterial
                map={fabricTexture}
                transparent
                opacity={0.93}
                roughness={0.72}
                metalness={0.04}
              />
            </mesh>

            {/* Lower Torso / Waist */}
            <mesh position={[0, -0.24, 0]} renderOrder={1}>
              <cylinderGeometry args={[0.37, 0.4, 0.44, 24]} />
              <meshStandardMaterial
                map={fabricTexture}
                transparent
                opacity={0.93}
                roughness={0.72}
                metalness={0.04}
              />
            </mesh>

            {/* Shoulder Yoke */}
            <mesh position={[0, 0.39, 0]} scale={[1.02, 0.18, 0.62]} renderOrder={1}>
              <sphereGeometry args={[0.44, 18, 12]} />
              <meshStandardMaterial
                color={garmentColor}
                transparent
                opacity={0.86}
                roughness={0.65}
              />
            </mesh>

            {/* Collar / Neckline Detail */}
            {garmentStyle === "hoodie" ? (
              <mesh position={[0, 0.46, -0.06]} rotation={[0.35, 0, 0]} renderOrder={1}>
                <torusGeometry args={[0.16, 0.06, 10, 20, Math.PI * 1.4]} />
                <meshStandardMaterial
                  color={garmentColor}
                  transparent
                  opacity={0.9}
                  roughness={0.75}
                />
              </mesh>
            ) : (
              <mesh position={[0, 0.43, 0.05]} rotation={[0.45, 0, 0]} renderOrder={1}>
                <torusGeometry args={[0.15, 0.035, 8, 20]} />
                <meshStandardMaterial
                  color="#27272A"
                  transparent
                  opacity={0.65}
                  roughness={0.6}
                />
              </mesh>
            )}

            {/* Front Placket / Lapel Accent for Blazers, Jackets & Overcoats */}
            {isOpenFront && (
              <mesh position={[0, -0.02, 0.24]} renderOrder={1}>
                <boxGeometry args={[0.045, 0.86, 0.03]} />
                <meshStandardMaterial
                  color="#18181B"
                  transparent
                  opacity={0.42}
                  roughness={0.5}
                />
              </mesh>
            )}

            {/* Left Pivoted Sleeve + Cuff */}
            <group ref={leftSleevePivotRef} position={[0.41, 0.36, 0]}>
              <mesh position={[0, -0.27, 0]} renderOrder={1}>
                <cylinderGeometry args={[0.125, 0.095, 0.54, 14]} />
                <meshStandardMaterial
                  color={garmentColor}
                  transparent
                  opacity={0.82}
                  roughness={0.68}
                />
              </mesh>
              <mesh position={[0, -0.54, 0]} renderOrder={1}>
                <cylinderGeometry args={[0.098, 0.092, 0.06, 14]} />
                <meshStandardMaterial
                  color="#27272A"
                  transparent
                  opacity={0.55}
                  roughness={0.7}
                />
              </mesh>
            </group>

            {/* Right Pivoted Sleeve + Cuff */}
            <group ref={rightSleevePivotRef} position={[-0.41, 0.36, 0]}>
              <mesh position={[0, -0.27, 0]} renderOrder={1}>
                <cylinderGeometry args={[0.125, 0.095, 0.54, 14]} />
                <meshStandardMaterial
                  color={garmentColor}
                  transparent
                  opacity={0.82}
                  roughness={0.68}
                />
              </mesh>
              <mesh position={[0, -0.54, 0]} renderOrder={1}>
                <cylinderGeometry args={[0.098, 0.092, 0.06, 14]} />
                <meshStandardMaterial
                  color="#27272A"
                  transparent
                  opacity={0.55}
                  roughness={0.7}
                />
              </mesh>
            </group>
          </group>
        )}
      </group>
    </>
  );
}

export interface ARGarmentSceneProps {
  transformRef: React.MutableRefObject<GarmentTransform>;
  telemetryRef?: React.MutableRefObject<PoseTelemetry>;
  canvasRef?: React.MutableRefObject<HTMLCanvasElement | null>;
  garmentColor: string;
  garmentStyle?: GarmentStyle;
  modelUrl?: string;
}

export function ARGarmentScene({
  transformRef,
  telemetryRef,
  canvasRef,
  garmentColor,
  garmentStyle = "blazer",
  modelUrl,
}: ARGarmentSceneProps) {
  return (
    <div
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
        gl={{
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        }}
        dpr={[1, 2]}
        onCreated={({ gl }) => {
          if (canvasRef) {
            canvasRef.current = gl.domElement;
          }
        }}
      >
        <ambientLight intensity={1.15} />
        <directionalLight position={[2, 4, 5]} intensity={1.25} />
        <directionalLight position={[-3, 1, 3]} intensity={0.45} />
        <ArticulatedGarmentMesh
          transformRef={transformRef}
          telemetryRef={telemetryRef}
          garmentColor={garmentColor}
          garmentStyle={garmentStyle}
          modelUrl={modelUrl}
        />
      </Canvas>
    </div>
  );
}
