# ImagePlayground v0.2.0

Mobile studio update with grouped filters, fixed controls, direct comparison dragging and custom kernels. Drive initialization now runs before sync. Kernel dimensions range from 1 to 15 per axis. Weights apply as displayed (cross-correlation), with clamped edges, unchanged alpha and the lower-right central anchor for even sizes. Large dense grids can slow full-resolution export.

A local-first, non-destructive image editor for AppLauncher. Import an image, stack adjustable transformations, inspect intermediate outputs, and compare any two outputs using a vertical or horizontal divider.

Global undo/redo covers layer structure (add, delete, enable, reorder); each layer has independent parameter undo/redo. Editing an earlier layer rerenders all subsequent layers without losing them. Original bytes and saved PNG results are retained separately from project metadata.

The hosted app uses the current Workspace profile, local IndexedDB, and Google Drive binary backup through PWA-GoogleDrive. Changes are saved locally and scheduled for sync once Drive is connected. Conflicts preserve local data; explicit Restore replaces local projects only after confirmation. Rename or delete projects and remove saved results with confirmation. Export PNG works locally, without Drive. Source images and saved results are limited to 20 MiB each for synchronization. Rendering has a 40 million pixel limit. The standalone development page is local-only.

Initial toys: crop, resize, rotation, flip, brightness, contrast, saturation, hue, blur, sharpen, pixelate, vignette. Memes and GIFs are future work.

Development: `npm test`, `python3 package.py`. Serve the repository over HTTP for the local-only editor or use AppLauncher for profile and cloud functionality.
