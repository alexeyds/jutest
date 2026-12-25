import { DeclarationCollector } from "#jutest/declaration-collector/index";
import { specDeclarationApi } from "#jutest/spec/index";

let declarationCollectors = new WeakMap();

export let Jutest = {
  create() {
    let declarationCollector = new DeclarationCollector({
      closedMessage: "Top-level specs can only be added while their test file is being loaded by jutest. Use the suite body's argument to add specs inside a suite.",
    });
    let api = specDeclarationApi({ onSpec: spec => declarationCollector.addSpec(spec) });
    let jutest = Object.assign(api.describe, api);

    declarationCollectors.set(jutest, declarationCollector);

    return jutest;
  },

  declarationCollector(jutest) {
    return declarationCollectors.get(jutest);
  },
};
