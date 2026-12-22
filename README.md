# ImagePlayground v0.3.0

## Creative lab and Computer vision

Open Filters and expand either category. Choose a tool, adjust its rules and tap Preview. Tap the preview to return to the input. Apply layer commits one reversible change. Reopen it from Adjust → Edit rules & AI profile. The layer input includes enabled earlier stages. A new filter starts at the end of the stack.

* Fluid transports dye through a velocity grid with pressure projection, damping and diffusion. Tap to position the vortex.
* Genetics crosses the input with a donor. Select by brightness, edges or distance from a tap. Larger blocks inherit more of the same region. Choose chroma, texture, broad tone or full RGB. Start with zero mutation to see the selection. Increase mutation to break its boundaries. Stack Colonies to evolve the result.
* Colonies runs a seeded population over the image. Brightness and density determine initial occupation. Agents compete for space based on crowding, brightness similarity and survival rules. Set speed to zero for stationary cellular automata.
* Recursion maps the image back into its own frame. Tap four corners clockwise from top left. Snap edges refines both sides of each corner locally. Adjust search distance or undo if it picks the wrong boundary.
* Rebuild chooses overlapping shapes by testing which candidate reduces squared color error most. Material lights an image-derived height map. Start with gold or chrome, rotate the light and add refraction. Fractal maps the input through repeated complex squaring. Tap to move its origin.
* Mosaic matches local colors against up to 24 photos. Increase variety to discourage repeating a tile.
* Fourier offers RGB band pass, band stop, log spectrum and phase-only reconstruction. Hybrid combines the blurred first image with detail from the second. Align the donor using offset and zoom. Check the result at thumbnail size and up close.
* Adaptive thresholds against a neighborhood mean. Harris marks corner peaks. K-means learns a palette. DoG subtracts two approximate Gaussian blurs.

### Offline profile exchange

Each of these 14 tools displays a histogram and summary. Choose any required references and optionally enter a creative goal. Export AI ZIP includes the current layer input, reference PNGs, PROMPT.txt and analysis.json with statistics, nine spatial zones and a complete profile template. These are rendered copies. Only share the archive if you want the recipient to see these images. The editor never sends the ZIP to a model automatically.

Give the archive to an image-capable model that can open ZIPs. Ask it to follow PROMPT.txt and return profile.json. In the same mode choose Load profile, inspect the preview and editable settings, then apply. Profiles are data only. They use version 1, a mode ID and a complete settings object. Reference photos stay with the project and must be selected separately when reusing a profile elsewhere. Existing references are retained until project deletion for undo and backup.

### Resolution and performance

The layer input in the brief uses the preview pipeline capped at 1600 pixels. References are normalized to PNG at up to 1024 pixels, or 256 for mosaic sources. Effects use bounded grids to limit phone memory. Long edges are 192 for Rebuild, 320 for Fluid and Colonies, 384 for Genetics and K-means, 1280 for Mosaic, 1600 for Recursion and 768 for other new modes. Fourier uses a 256 × 256 grid. The result is resampled to the layer dimensions before mixing. This limits fine detail even on full-size export. High iteration counts may take time.

## Geometry and comparison

New Guides layers expand uniformly around the mean of the four corners until the first corner touches the image boundary. Toggle Expand to fit to use the original box. Existing guide layers retain their original framing. Square crop and Keep image ratio remain independent choices.

Crop and Resize support free dimensions, locking the current ratio, the input ratio and landscape or portrait presets. Geometry runs before effects. Opening an older mixed stack groups geometry first while keeping the relative order within each group. The next save persists that order. Comparison includes only earlier stages since the last aspect ratio change, allowing for pixel rounding.

## Guided perspective and effect controls

Open Geometry → Guides. Tap two endpoints per side, either two opposite sides or two sides meeting at a corner. A corner implies a parallelogram. With opposite sides, align corresponding endpoints. A third crossing line refines one boundary. The dashed outline previews the inferred crop. Drag handles to refine, then choose Square crop or Keep image ratio. The latter uses the input aspect ratio. The app cannot infer the actual physical dimensions of the subject. Near-horizontal and near-vertical lines work best. Reopen Guides under Adjust to edit the points against the input to that layer.

Lens corrects or exaggerates radial distortion with adjustable zoom. Skew shears both axes. Twirl controls rotation and radius. Out-of-frame samples are transparent. Mix blends same-size effects with their input. Edges includes Reverse, Hardness and Overlay after Sobel detection. Increase Overlay for dark outlines on the source. Each adjustment stays in its layer history.

## Filter browser

Tap any category to expand or collapse it. Light & color opens first. The 53 tools include eight geometry effects and the custom matrix editor offers 21 presets. Edges uses Sobel magnitude. Bilateral uses a luminance range and spatial weighting. Erode and Dilate operate per color channel. Grain is reproducible for a given seed and image size. Spatial effects depend on the rendered pixel grid, so preview and full-size output may differ in fine detail. Existing projects need no conversion.

Mobile studio update with grouped filters, fixed controls, direct comparison dragging and custom kernels. Drive initialization now runs before sync. Kernel dimensions range from 1 to 15 per axis. Weights apply as displayed (cross-correlation), with clamped edges, unchanged alpha and the lower-right central anchor for even sizes. Large dense grids can slow full-resolution export.

A local-first, non-destructive image editor for AppLauncher. Import an image, stack adjustable transformations, inspect intermediate outputs, and compare any two outputs using a vertical or horizontal divider.

Global undo/redo covers layer structure (add, delete, enable, reorder); each layer has independent parameter undo/redo. Editing an earlier layer rerenders all subsequent layers without losing them. Original bytes and saved PNG results are retained separately from project metadata.

The hosted app uses the current Workspace profile, local IndexedDB, and Google Drive binary backup through PWA-GoogleDrive. Changes are saved locally and scheduled for sync once Drive is connected. Conflicts preserve local data; explicit Restore replaces local projects only after confirmation. Rename or delete projects and remove saved results with confirmation. Export PNG works locally, without Drive. Source images and saved results are limited to 20 MiB each for synchronization. Rendering has a 40 million pixel limit. The standalone development page is local-only.

Initial toys: crop, resize, rotation, flip, brightness, contrast, saturation, hue, blur, sharpen, pixelate, vignette. Memes and GIFs are future work.

Development: `npm test`, `python3 package.py`. Serve the repository over HTTP for the local-only editor or use AppLauncher for profile and cloud functionality.
