import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

export function applySourceOverrides(sourceOverrides, { onLoad }) {
  let overrides = new Map(Object.entries(sourceOverrides));
  let loadedFiles = new Set();

  registerHooks({
    load(url, context, nextLoad) {
      let loadedModule = nextLoad(url, context);
      let file = url.startsWith('file:') ? fileURLToPath(url) : null;

      if (!overrides.has(file)) {
        return loadedModule;
      }

      if (!loadedFiles.has(file)) {
        loadedFiles.add(file);
        onLoad(file);
      }

      return { ...loadedModule, source: overrides.get(file) };
    },
  });
}
