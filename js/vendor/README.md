# Local camera assets

The camera option loads these local files only after the user grants camera access. The gallery itself needs no camera. Use a recent browser with WebAssembly SIMD and WebGL support on HTTPS or localhost. Serve `.mjs` and `.js` as JavaScript, and `.wasm` as `application/wasm`.

- `vision_bundle.mjs`, `vision_wasm_internal.js`, and `vision_wasm_internal.wasm` are from [MediaPipe Tasks Vision 0.10.21](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.21) by Google. The Apache 2.0 license is included. Only the SIMD build is bundled.
- [Hand Landmarker, float16 v1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) is the Google MediaPipe model bundle. [Model details](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker#models).

Camera frames stay in the browser. The front camera is preferred, and the microphone is never requested. Hold one hand fully in frame with the palm facing the camera. Point with the index finger, open the hand to extend all four fingers, or tap the tip of the index finger with the thumb to pinch. Gesture thresholds assume a front-facing hand and may be less reliable when the hand is turned sideways or backlit.
