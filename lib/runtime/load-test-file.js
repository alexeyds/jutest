import { pathToFileURL } from "url";
import { DeclarationCollector } from "#jutest/declaration-collector/index";
import { specDeclarationApi } from "#jutest/spec/index";
import { scopeDeclarationApi } from "#jutest/spec-scope/index";
import { TestNode } from "#runtime/test-node/index";

export async function loadTestFile(file, declarationCollector) {
  let { specs } = await declarationCollector.collect(() => import(pathToFileURL(file)));
  let fileNode = TestNode.file(file);

  await addSpecs(fileNode, specs);

  return fileNode;
}

async function addSpecs(parentNode, specs) {
  for (let spec of specs) {
    if (spec.isSuite()) {
      await addSuite(parentNode, spec);
    } else {
      parentNode.addChildSpec(spec);
    }
  }
}

async function addSuite(parentNode, suite) {
  let { specs, scope } = await runSuiteBody(suite);
  let loadedSuite = suite.updateScope(ownScope => ownScope.extend(scope));

  await addSpecs(parentNode.addChildSpec(loadedSuite), specs);
}

function runSuiteBody(suite) {
  let collector = new DeclarationCollector({
    closedMessage: `Suite "${suite.name}" has already been loaded. Specs, setups, teardowns, etc. can only be added inside its body.`,
  });

  return collector.collect(() => suite.body({
    ...specDeclarationApi({ onSpec: spec => collector.addSpec(spec) }),
    ...scopeDeclarationApi({ onScope: (scope, callSite) => collector.addScope(scope, callSite) }),
  }));
}
