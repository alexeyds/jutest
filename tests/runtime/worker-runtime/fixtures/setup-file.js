import { registerHooks } from "node:module";

registerHooks({
  load(url, context, nextLoad) {
    let loadedModule = nextLoad(url, context);

    if (!url.endsWith('/precompiled.js')) {
      return loadedModule;
    }

    return { ...loadedModule, source: String(loadedModule.source).replace('SOURCE', 'compiled') };
  },
});

await Promise.resolve();
globalThis.isSetupFinished = true;
