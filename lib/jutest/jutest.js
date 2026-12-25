import { DeclarationCollector } from "#jutest/declaration-collector/index";
import { specDeclarationApi } from "#jutest/spec/index";
import { SpecScope, scopeDeclarationApi } from "#jutest/spec-scope/index";

let declarationCollectors = new WeakMap();

export let Jutest = {
  create() {
    let declarationCollector = new DeclarationCollector({
      closedMessage: "Top-level specs can only be added while their test file is being loaded by jutest. Use the suite body's argument to add specs inside a suite.",
    });

    return createInstance({ declarationCollector, scope: SpecScope.empty() });
  },

  declarationCollector(jutest) {
    return declarationCollectors.get(jutest);
  },
};

function createInstance({ declarationCollector, scope }) {
  let api = specDeclarationApi({
    onSpec: spec => declarationCollector.addSpec(spec.updateScope(specScope => scope.extend(specScope))),
  });

  let jutest = Object.assign(api.describe, api, {
    configureNewInstance(configure) {
      return createInstance({ declarationCollector, scope: scope.extend(collectScope(configure)) });
    },
  });

  declarationCollectors.set(jutest, declarationCollector);

  return jutest;
}

function collectScope(configure) {
  let collector = new DeclarationCollector({
    closedMessage: "Jutest instances can only be configured inside the configureNewInstance's body. Async/delayed configuration is not supported.",
  });
  let api = scopeDeclarationApi({ onScope: (scope, callSite) => collector.addScope(scope, callSite) });

  return collector.collectSync(() => configure(api)).scope;
}
