# Finish Lab

**[Open the brass lamp in Finish Lab](https://axonqq.github.io/finish-lab/?model=lamp&metal=brass&a=0.14&b=0.68)** · Drag the divider to compare two finishes.

![One brass dome lamp rendered three times with roughness 0.14, 0.41 and 0.68](lamp.jpg)

The same lamp, the same camera and the same light. Look at the white rectangle reflected in the brass. At 0.14 you can see the edges of the softbox. At 0.68 you can barely make out its shape.

**[Download the studio](https://github.com/axonqq/finish-lab/archive/refs/heads/main.zip)** · [Try the experiment](#try-the-experiment) · [Bring your own GLB](#bring-your-own-glb) · [Render from the terminal](#render-from-the-terminal) · [Codex prompts](PROMPTS.md)

Unzip the folder and open **index.html** in a recent browser with WebGL 2. The viewer works offline. No install, API key or account required.

Without WebGL 2 you can still compare and download two saved renders per subject. Each pair uses a fixed material and light at roughness 0.14 and 0.68. Live editing, custom GLB files and the pixel test require the 3D renderer. [Try the saved renders](https://axonqq.github.io/finish-lab/?model=lamp&preview=1).

![Finish Lab showing a nickel camera with two roughness settings in a split view](studio.jpg)

## Try the experiment

1. Pick **Dome lamp**, select the gold-colored **Brass** swatch and keep **Studio** lighting.
2. Set A to **0.14** and B to **0.68**. Use the arrow keys on a slider for 0.01 increments.
3. Drag the white divider across the shade. Drag the product to orbit. Press Home while the canvas has focus to reset the camera.
4. Choose **Export → Three finishes** for a labeled sheet with A, the midpoint and B.
5. Choose **Export → Test repeatability**. The app renders A, then B, then A again at 960 × 720 and compares all 691,200 pixels on your device.

![The same camera path on either side of a moving divider. Brass shifts from polished to matte.](sweep.gif)

The video above uses a moving camera. Each side shares exactly the same camera pose at every instant. The repeatability test uses a fixed pose.

### What the numbers mean

A pixel counts as changed if any rendered channel differs. The first count compares A with B. The second compares the original A with its repeat. A zero there means identical pixels **for that run on that device**. Browsers, GPU drivers and viewports can produce different results.

Roughness controls how sharply the environment is reflected. Values are unitless shader parameters. The five metals are visual presets, and the soft floor shadow is an approximation. Use a physical sample to approve a manufactured finish.

## Bring your own GLB

Use **Open GLB** to load a local, self-contained binary glTF 2.0 model up to 24 MiB. Pick a material in **Replace material**. All meshes sharing that slot receive the selected metal. Other slots keep their imported materials. Your model stays on the device.

Use a static mesh with embedded textures and buffers. External references, Draco, Meshopt and KTX2 decoders are unsupported. The chosen slot is replaced with the lab material, including its color and roughness. A large model can exceed your GPU memory even if the file is small.

Use **Copy prompt for Codex** for a brief with the current settings. **Copy scene link** is available for built-in subjects over HTTP or HTTPS. The link encodes settings only. For a local file, save the JSON recipe and keep your GLB alongside it.

## Render from the terminal

The optional command-line tools use Node.js 22+ and Playwright. Check out the project and run the following from the repository root.

```sh
npm ci
npx playwright install chromium
npm test
npm run check
npm run render -- --model lamp --metal brass --light studio --a 0.14 --b 0.68 --out lamp-proof
```

If you already have Chromium, set `CHROMIUM_PATH` to its executable to skip the browser download. The renderer uses an isolated, muted browser, software WebGL and a temporary loopback server. The first install requires network access.

**lamp-proof** must be a new directory. You get two clean 2400 × 1800 PNGs, a split PNG, a 3000 × 1076 labeled sheet and a JSON recipe with the repeat test. A nonzero repeat count sets exit code 2 so a build can flag it for inspection.

| Option | Choices |
| --- | --- |
| `--model` | `camera`, `lamp`, `watch`, `radio` |
| `--metal` | `nickel`, `brass`, `copper`, `steel`, `carbon` |
| `--light` | `studio`, `day`, `ember` |
| `--a`, `--b` | Roughness from 0 to 1 |
| `--yaw`, `--pitch` | −180 to 180 degrees and −8 to 80 degrees |
| `--zoom` | 0.6 to 3.8 |
| `--split` | Divider from 0.04 to 0.96 in the still export |
| `--out` | New directory for stills or a new .mp4 filename for motion |

### Make a six-second clip

Install FFmpeg with libx264 on your PATH. The motion command renders a gentle orbit and animates the divider, exporting a 1280 × 960 silent H.264 loop at 24 fps.

```sh
npm run motion -- --model lamp --metal brass --a .14 --b .68 --out brass.mp4
```

### Run the viewer locally

```sh
npm run dev
```

Open [the lamp preset](http://127.0.0.1:4173/?model=lamp&metal=brass&a=0.14&b=0.68) while the local server is running. It serves only the viewer and its required assets. Set PORT to use another port.

## How it works

- [models.js](models.js) builds four objects from parametric geometry, canvas lettering and seeded texture noise.
- [studio.js](studio.js) makes three lighting rigs from emissive panels and prefilters their reflections using Three.js PMREM. The renderer reuses two complete frames while you drag the divider.
- [settings.js](settings.js) validates shared controls and generates the brief. [app.js](app.js) handles the viewer, export, sweep and pixel comparison.
- [check.mjs](check.mjs) exercises the actual viewer, including material selection on a generated GLB, slider input, error recovery, downloads and mobile layout.
- [build.mjs](build.mjs) bundles the selected Three.js modules. Run `npm run build` after changing the dependency. The checked-in runtime contains library code only.

## Credits

The controlled roughness experiment was inspired by [Astra 3D Studio](https://github.com/0xCodez/astra-3d-studio). Finish Lab uses its own product models, lighting rigs, controls and tests. The viewer bundles [Three.js](https://threejs.org/) r187, distributed under its [MIT license](THREE-LICENSE.txt).
