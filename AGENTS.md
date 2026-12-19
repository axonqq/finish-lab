# Working on Finish Lab

Start with the user's product, the material slot and the one property they want to compare. For a controlled test, keep the geometry, color, lighting, camera and resolution fixed. Record any other change explicitly.

## Quick path

- For the built-in lamp, run `npm ci`, install Playwright Chromium if needed, then run `npm run render -- --model lamp --metal brass --light studio --a .14 --b .68 --out proof-lamp`. Pick an unused output folder. CHROMIUM_PATH can point to an existing Chromium executable.
- For a local model, use the browser's Open GLB control. Read the selected slot back from the interface. Do not upload a user's model, include a local path in a shared link or add their model to a commit.
- For video, use `npm run motion -- --model lamp --metal brass --a .14 --b .68 --out sweep.mp4` with FFmpeg on PATH. Use a new filename. Keep playback muted and use extracted stills for review.

## Inspect the result

- Open the actual A and B files. Identify the highlight that changed. Check the framing, seams, silhouette and whether the target material is visible.
- Read recipe.json before reporting numerical results. The 960 × 720 repeatability check is separate from the full-size exports. Report GPU or browser differences honestly.
- Run `npm test` and `npm run check` after changes to the renderer or interface. Verify both the HTTP page and directly opened index.html. Keep the offline path usable.
- Modify the source modules. Regenerate three-webgl.js with `npm run build` only when changing the vendor bundle. Preserve THREE-LICENSE.txt.
- Keep generated exports and node_modules out of commits. Never replace an existing user's image without permission.
