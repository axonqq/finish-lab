import { build } from 'esbuild';
import { copyFile } from 'node:fs/promises';

// The generated file contains only published Three.js modules. All studio code is separate.
await build({
  stdin: { contents: `
    export {
      ACESFilmicToneMapping, AmbientLight, Box3, BoxGeometry, CanvasTexture,
      CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
      Euler, Group, HemisphereLight, LatheGeometry, LinearFilter, LoadingManager,
      Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoColorSpace,
      Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight,
      RepeatWrapping, RingGeometry, Scene, Shape, ShapeGeometry, SphereGeometry,
      SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer
    } from 'three';
    export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
    export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
    export { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
  `, resolveDir: process.cwd(), sourcefile: 'runtime.mjs' },
  globalName: 'THREE', format: 'iife', bundle: true, minify: true,
  outfile: 'three-webgl.js', legalComments: 'inline', target: 'es2022',
  banner: { js: '/* Three.js r187 | MIT | See THREE-LICENSE.txt | Rebuild with npm run build */' }
});
await copyFile('node_modules/three/LICENSE', 'THREE-LICENSE.txt');
