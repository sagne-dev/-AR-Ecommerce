
# AR Virtual Try-On Technical Design

## 1. Objective

Implement a real-time, browser-based AR Virtual Try-On experience.

The system must:
- Access the user's camera after permission.
- Detect body pose landmarks.
- Estimate garment placement from visible landmarks.
- Render a 3D garment over the live video.
- Update the garment transform as the user moves.
- Clean up camera and rendering resources safely.

## 2. Technology

- MediaPipe Tasks Vision for pose tracking.
- Three.js for 3D rendering.
- React Three Fiber for React integration.
- Drei for useful Three.js abstractions.
- GLB/GLTF for garment assets.
- React hooks for lifecycle management.

## 3. Processing Pipeline

```text
CAMERA
  |
  v
VIDEO FRAME
  |
  v
MEDIAPIPE POSE DETECTION
  |
  v
POSE LANDMARKS
  |
  v
LANDMARK VALIDATION
  |
  v
COORDINATE TRANSFORMATION
  |
  v
GARMENT TRANSFORM CALCULATION
  |
  v
THREE.JS RENDERING
  |
  v
LIVE AR PREVIEW
```

## 4. Camera Management

Create a dedicated camera-management module.

Responsibilities:
- Request camera permission.
- Initialize the selected camera.
- Attach the stream to a video element.
- Handle camera errors.
- Support stopping the camera.
- Release all media tracks during cleanup.

Requirements:
- Camera initialization must happen after explicit user interaction.
- Use appropriate video constraints.
- Prefer a suitable resolution without unnecessarily increasing processing cost.
- Handle permission denial.
- Handle missing cameras.
- Handle camera devices that become unavailable.
- Avoid opening multiple streams.
- Stop all tracks when leaving the fitting room.

Do not upload or store video frames by default.

## 5. Pose Tracking

Use MediaPipe Pose Landmarker through `@mediapipe/tasks-vision`.

Create:

`src/features/ar-try-on/hooks/usePoseTracking.ts`

Responsibilities:
- Load the MediaPipe model.
- Initialize the pose landmarker.
- Process video frames.
- Retrieve landmarks.
- Validate tracking results.
- Expose tracking status.
- Release resources when no longer needed.

Track relevant landmarks, including:
- Left shoulder.
- Right shoulder.
- Left elbow.
- Right elbow.
- Left hip.
- Right hip.
- Relevant torso landmarks.

Use landmark visibility or confidence information where available.

Do not assume that every frame contains valid landmarks.

Handle:
- No person detected.
- Partially visible body.
- Poor lighting.
- Temporary tracking loss.
- Model loading failure.

## 6. Coordinate System

MediaPipe image landmarks and Three.js world coordinates are different coordinate systems.

Implement a documented conversion layer.

Account for:
- Normalized landmark coordinates.
- Video dimensions.
- Canvas dimensions.
- Device pixel ratio.
- Aspect ratio.
- Mirrored camera preview.
- Model orientation.
- Three.js coordinate conventions.

The video and WebGL overlay must remain aligned.

Do not apply mirroring independently to the video and garment without verifying alignment.

## 7. Garment Placement

Create a dedicated transformation module.

Example:

`src/features/ar-try-on/calculations/garmentTransforms.ts`

For an upper-body garment, use shoulder landmarks to estimate:
- Horizontal center.
- Shoulder width.
- Garment scale.
- Garment rotation.

Use torso and hip landmarks to improve vertical placement where appropriate.

The calculations must be separated from rendering components.

Use smoothing to reduce visible jitter.

Implement safe fallbacks when landmarks are missing.

Do not use arbitrary hardcoded coordinates as the final tracking solution.

## 8. 3D Rendering

Create:

`src/features/ar-try-on/components/ARGarmentScene.tsx`

Responsibilities:
- Initialize the Three.js scene.
- Render the selected garment.
- Update garment transforms.
- Handle lighting.
- Handle camera and canvas sizing.
- Load and dispose of 3D resources.

Use GLB/GLTF models where available.

Provide a procedural placeholder garment only as a development fallback.

Clearly distinguish placeholder assets from production-ready garment assets.

## 9. Garment Asset Requirements

Garment models should have:
- Consistent orientation.
- Known origin and pivot.
- Documented scale.
- Reasonable polygon count.
- Optimized textures.
- Compatible GLB/GLTF format.

Each model must be tested inside the actual AR scene.

A generic 3D model may demonstrate positioning but does not guarantee realistic garment fitting.

## 10. User Controls

The fitting room should support:
- Start camera.
- Stop camera.
- Switch product.
- Adjust visual garment scale.
- Reset garment position.
- Capture snapshot.
- Exit fitting room.

Show clear loading and tracking states.

Provide helpful messages when the camera or pose model is unavailable.

## 11. Performance

The target is a smooth real-time experience.

Use 30 FPS as a performance target for suitable devices, not as a guaranteed result.

Measure:
- Pose processing time.
- Rendering frame rate.
- Model loading time.
- Camera initialization time.
- Memory usage.

Optimization requirements:
- Avoid React state updates for every frame.
- Avoid unnecessary object allocation in the tracking loop.
- Reuse Three.js objects.
- Dispose of unused geometries, materials, and textures.
- Avoid unnecessary rendering work.
- Consider worker-based processing only when profiling shows it is beneficial.

## 12. Snapshot Capture

Capture the current fitting-room preview only after the user requests it.

If combining video and WebGL output:
- Ensure both layers use matching dimensions.
- Respect mirroring.
- Handle canvas security restrictions.
- Handle capture errors.
- Do not save or upload snapshots automatically.

## 13. Resource Cleanup

Cleanup is mandatory.

On exit or unmount:
- Stop camera tracks.
- Cancel animation frames.
- Close or release MediaPipe resources.
- Dispose of Three.js resources.
- Remove event listeners.
- Release references that are no longer needed.

## 14. Important Technical Limitations

The first implementation is a 2D-landmark-driven 3D overlay.

It does not automatically provide:
- Accurate body measurements.
- Guaranteed clothing size recommendations.
- Realistic cloth deformation.
- Correct physical occlusion.
- Accurate fabric behavior.

Advanced occlusion, segmentation, depth estimation, and cloth simulation are separate future engineering tasks.

## 15. Suggested Module Structure

```text
features/ar-try-on/
  components/
    VirtualFittingRoom.tsx
    CameraPreview.tsx
    ARGarmentScene.tsx
    TryOnControls.tsx

  hooks/
    useCamera.ts
    usePoseTracking.ts

  calculations/
    garmentTransforms.ts
    coordinateMapping.ts
    smoothing.ts

  engine/
    createPoseLandmarker.ts
    createThreeScene.ts

  models/
    garmentLoader.ts

  types/
    pose.ts
    garment.ts
    camera.ts

  utils/
    cameraErrors.ts
    cleanup.ts
```

## 16. Acceptance Criteria

The AR feature is complete only when:

1. Camera starts after user interaction.
2. Permission errors are handled.
3. Pose landmarks are detected.
4. Garment positioning responds to body movement.
5. The video and WebGL overlay remain aligned.
6. Product switching works.
7. Visual scale adjustment works.
8. Snapshot capture works when supported.
9. Camera stops correctly.
10. Resources are cleaned up.
11. The experience handles tracking loss.
12. Performance has been measured on representative devices.
