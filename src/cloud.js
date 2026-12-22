import * as db from "./storage.js";
import { createCodec, APP_ID } from "./codec.js";
export async function connectCloud(profile, services, onStatus) {
  const { sync, profiles, binary } = services;
  const codec = createCodec({
    checksum: sync.checksum,
    describeBinaryAsset: binary.describeBinaryAsset,
  });
  let scheduler,
    restoring = false,
    ensured = false;
  const make = () =>
    sync.createSyncScheduler({
      profileId: profile.id,
      appId: APP_ID,
      codec,
      readBackup: async () => {
        await ensureProfile();
        const s = await db.snapshot();
        return { revision: s.revision, backup: s };
      },
      onStatus,
    });
  scheduler = make();
  return {
    changed() {
      if (!restoring) scheduler.changed();
    },
    async push() {
      await ensureProfile();
      return scheduler.now({ force: true });
    },
    async pull(confirm) {
      if (restoring) throw Error("Restore already running");
      restoring = true;
      try {
        scheduler.stop();
        await scheduler.idle();
        const before = await db.snapshot();
        const { head } = await sync.fetchRevision(profile.id, APP_ID);
        if (!head) throw Error("No cloud backup yet");
        if (!(await confirm(before, head))) return false;
        const data = await sync.downloadBackup(
          profile.id,
          APP_ID,
          head,
          () => {},
          { codec },
        );
        const blobs = new Map(),
          cache = new Map();
        for (const [id, a] of data.files) {
          if (!cache.has(a.hash))
            cache.set(
              a.hash,
              await sync.downloadBinaryAsset(profile.id, APP_ID, a),
            );
          blobs.set(id, cache.get(a.hash));
        }
        await db.restore({ projects: data.projects, blobs }, before.revision);
        sync.setSyncCursor(profile.id, APP_ID, {
          head: head.id,
          localRevision: before.revision + 1,
          pendingOperationId: null,
          pendingRevisionId: null,
          pendingLocalRevision: null,
        });
        onStatus({ phase: "synced" });
        return true;
      } finally {
        scheduler.stop();
        scheduler = make();
        restoring = false;
        const local = await db.snapshot();
        if (
          local.revision > 0 &&
          scheduler.cursor.localRevision !== local.revision
        )
          scheduler.changed();
      }
    },
    async start() {
      const local = await db.snapshot(),
        cursor = scheduler.cursor;
      if (local.revision > 0 && cursor.localRevision !== local.revision)
        scheduler.changed();
      else if (!local.projects.length) {
        try {
          await ensureProfile();
          const { head } = await sync.fetchRevision(profile.id, APP_ID);
          onStatus({ phase: head ? "restore available" : "ready" });
        } catch (error) {
          onStatus({ phase: "error", error });
        }
      }
    },
    stop() {
      scheduler.stop();
    },
  };
  async function ensureProfile() {
    if (ensured) return;
    const s = await profiles.status();
    if (!s.connected) throw Error("Connect Google Drive in Workspace first");
    const list = await profiles.remoteProfiles();
    const remote = Array.isArray(list) ? list : list.profiles;
    if (!remote?.some((p) => p.id === profile.id))
      await profiles.createRemoteProfile(profile.id, profile.name);
    ensured = true;
  }
}
