# ImagePlayground v0.2.3

## Geometry and comparison

New Guides layers expand uniformly around the mean of the four corners until the first corner touches the image boundary. Toggle Expand to fit to use the original box. Existing guide layers retain their original framing. Square crop and Keep image ratio remain independent choices.

Crop and Resize support free dimensions, locking the current ratio, the input ratio and landscape or portrait presets. Geometry runs before effects. Opening an older mixed stack groups geometry first while keeping the relative order within each group. The next save persists that order. Comparison includes only earlier stages since the last aspect ratio change, allowing for pixel rounding.

## Guided perspective and effect controls

Open Geometry → Guides. Tap two endpoints per side, either two opposite sides or two sides meeting at a corner. A corner implies a parallelogram. With opposite sides, align corresponding endpoints. A third crossing line refines one boundary. The dashed outline previews the inferred crop. Drag handles to refine, then choose Square crop or Keep image ratio. The latter uses the input aspect ratio. The app cannot infer the actual physical dimensions of the subject. Near-horizontal and near-vertical lines work best. Reopen Guides under Adjust to edit the points against the input to that layer.

Lens corrects or exaggerates radial distortion with adjustable zoom. Skew shears both axes. Twirl controls rotation and radius. Out-of-frame samples are transparent. Mix blends same-size effects with their input. Edges includes Reverse, Hardness and Overlay after Sobel detection. Increase Overlay for dark outlines on the source. Each adjustment stays in its layer history.

## Filter browser

Tap any category to expand or collapse it. Light & color opens first. The 39 tools include four new geometry effects and the custom matrix editor offers 21 presets. Edges uses Sobel magnitude. Bilateral uses a luminance range and spatial weighting. Erode and Dilate operate per color channel. Grain is reproducible for a given seed and image size. Spatial effects depend on the rendered pixel grid, so preview and full-size output may differ in fine detail. Existing projects need no conversion.

Mobile studio update with grouped filters, fixed controls, direct comparison dragging and custom kernels. Drive initialization now runs before sync. Kernel dimensions range from 1 to 15 per axis. Weights apply as displayed (cross-correlation), with clamped edges, unchanged alpha and the lower-right central anchor for even sizes. Large dense grids can slow full-resolution export.

A local-first, non-destructive image editor for AppLauncher. Import an image, stack adjustable transformations, inspect intermediate outputs, and compare any two outputs using a vertical or horizontal divider.

Global undo/redo covers layer structure (add, delete, enable, reorder); each layer has independent parameter undo/redo. Editing an earlier layer rerenders all subsequent layers without losing them. Original bytes and saved PNG results are retained separately from project metadata.

The hosted app uses the current Workspace profile, local IndexedDB, and Google Drive binary backup through PWA-GoogleDrive. Changes are saved locally and scheduled for sync once Drive is connected. Conflicts preserve local data; explicit Restore replaces local projects only after confirmation. Rename or delete projects and remove saved results with confirmation. Export PNG works locally, without Drive. Source images and saved results are limited to 20 MiB each for synchronization. Rendering has a 40 million pixel limit. The standalone development page is local-only.

Initial toys: crop, resize, rotation, flip, brightness, contrast, saturation, hue, blur, sharpen, pixelate, vignette. Memes and GIFs are future work.

Development: `npm test`, `python3 package.py`. Serve the repository over HTTP for the local-only editor or use AppLauncher for profile and cloud functionality.
