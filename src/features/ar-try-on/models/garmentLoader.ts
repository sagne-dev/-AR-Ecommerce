import {
  Mesh,
  type Bone,
  type Material,
  type Object3D,
  SkinnedMesh,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export interface LoadedGarmentRig {
  scene: Object3D;
  spineBone: Bone | null;
  leftUpperArmBone: Bone | null;
  rightUpperArmBone: Bone | null;
}

function findBoneByNames(root: Object3D, candidates: string[]): Bone | null {
  let matched: Bone | null = null;
  const lowerCandidates = candidates.map((c) => c.toLowerCase());

  root.traverse((obj) => {
    if (matched) return;
    if (obj instanceof SkinnedMesh && obj.skeleton) {
      for (const bone of obj.skeleton.bones) {
        const name = bone.name.toLowerCase();
        if (lowerCandidates.some((c) => name.includes(c))) {
          matched = bone;
          break;
        }
      }
    }
  });

  return matched;
}

export function disposeObject3D(root: Object3D | null): void {
  if (!root) return;
  root.traverse((obj) => {
    if (obj instanceof Mesh) {
      obj.geometry?.dispose();
      const materials: Material[] = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];
      for (const mat of materials) {
        if (!mat) continue;
        for (const value of Object.values(mat)) {
          if (value && typeof value === "object" && "dispose" in value) {
            (value as { dispose: () => void }).dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

export async function loadGarmentModel(
  modelUrl: string,
): Promise<LoadedGarmentRig | null> {
  const loader = new GLTFLoader();
  try {
    const gltf = await loader.loadAsync(modelUrl);
    const scene = gltf.scene;
    const spineBone = findBoneByNames(scene, ["spine", "chest", "torso"]);
    const leftUpperArmBone = findBoneByNames(scene, [
      "leftupperarm",
      "left_arm",
      "leftarm",
      "arm_l",
    ]);
    const rightUpperArmBone = findBoneByNames(scene, [
      "rightupperarm",
      "right_arm",
      "rightarm",
      "arm_r",
    ]);

    return {
      scene,
      spineBone,
      leftUpperArmBone,
      rightUpperArmBone,
    };
  } catch {
    return null;
  }
}
