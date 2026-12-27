// Loaded by the generated service worker (see vite.config.ts).
//
// The hand-written workers this app used before kept serving the first
// index.html they had stored. After a deploy, that page asks for a bundle that
// is gone and stays blank. Remove what they stored and reload the pages they
// were serving.

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      if (!(await removeOldFiles())) return;

      const pages = await self.clients.matchAll({ type: "window" });
      for (const page of pages) {
        // With a "#" in the address, Safari and Firefox would only scroll.
        // Changing the address forces a real load.
        const url = new URL(page.url);
        if (url.hash) url.searchParams.set("updated", "1");
        // Not awaited: the load can only start once activation has finished.
        page.navigate(url.href);
      }
    })(),
  );
});

/** Returns whether an old worker had stored anything. */
async function removeOldFiles() {
  const names = await caches.keys();
  const own = names.filter((name) => /^plants-app-v\d+$/.test(name));
  await Promise.all(own.map((name) => caches.delete(name)));
  if (!names.includes("simple-pwa-v1")) return own.length > 0;

  // The first worker used a template name, and every site on the same github.io
  // address shares one cache storage. Take only this app's files out of it.
  const shared = await caches.open("simple-pwa-v1");
  const files = (await shared.keys()).filter((request) =>
    request.url.startsWith(self.registration.scope),
  );
  await Promise.all(files.map((request) => shared.delete(request)));
  return own.length + files.length > 0;
}
