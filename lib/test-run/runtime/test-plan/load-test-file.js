import { pathToFileURL } from "url";
import { DeclarationCollector } from "#jutest/declaration-collector/index";
import { specDeclarationApi } from "#jutest/spec/index";
import { SpecScope, scopeDeclarationApi } from "#jutest/spec-scope/index";
import { runJutestUserCode } from "#utils/user-code-boundary";
import { TestPlan } from "./test-plan.js";

export async function loadTestFile(file, declarationCollector) {
  let { specs } = await declarationCollector.collect(() => runJutestUserCode(() => import(pathToFileURL(file))));
  let testPlan = new TestPlan();
  let fileNode = testPlan.addFile(file);

  await addSpecs(testPlan, specs, fileNode);

  return testPlan;
}

async function addSpecs(testPlan, specs, parentNode) {
  for (let spec of specs) {
    if (spec.isSuite()) {
      await addSuite(testPlan, spec, parentNode);
    } else {
      testPlan.addSpec(spec, parentNode);
    }
  }
}

async function addSuite(testPlan, suite, parentNode) {
  let { specs, scope } = await runSuiteBody(suite);
  let loadedSuite = suite.updateScope(ownScope => ownScope.extend(scope));
  let suiteNode = testPlan.addSpec(loadedSuite, parentNode);

  await addSpecs(testPlan, specs, suiteNode);
}

function runSuiteBody(suite) {
  if (suite.body === null) {
    return { specs: [], scope: SpecScope.empty() };
  }

  let suiteTitle = suite.name ? `Suite "${suite.name}"` : 'Unnamed suite';
  let collector = new DeclarationCollector({
    closedMessage: `${suiteTitle} has already been loaded. Specs, setups, teardowns, etc. can only be added inside its body.`,
  });

  return collector.collect(() => runJutestUserCode(suite.body, {
    ...specDeclarationApi({ onSpec: spec => collector.addSpec(spec) }),
    ...scopeDeclarationApi({ onScope: (scope, callSite) => collector.addScope(scope, callSite) }),
  }));
}
