# v0.1.0

Initial local-first image editor with 12 basic transformation toys, non-destructive ordered layers, independent structural and per-layer parameter histories, intermediate output viewing and two-axis split comparison, profile-specific projects and saved results, and full-resolution PNG export.

Cloud support requires the PWA-GoogleDrive v0.1.31 Worker and the AppLauncher v0.1.30 host. The app will never silently merge divergent histories; local edits remain available and a user can explicitly restore the cloud head. Deletion is reflected in later revisions; retained history is subject to the shared retention policy.

Limits: 20 MiB per original and saved result, 40 million pixels for full-resolution intermediate images. Large PNGs can still be exported locally. Background sync runs while the app is active; pending local edits are retried on reopen. Meme and GIF tools are future work.
