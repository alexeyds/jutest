import { pathToFileURL } from "url";
import { EventFeedMixin } from "#utils/event-feed";
import { runTestNode } from "#test-run/runtime/run-test-node/index";
import { LineFilter } from "#test-run/runtime/line-filter";
import { RuntimeEvents } from "#test-run/data/runtime-events";
import { TagFilter } from "#test-run/runtime/tag-filter";
import { loadTestPlan } from "#test-run/runtime/test-plan/index";
import { TestTree } from "#test-run/data/test-tree/index";
import { runJutestUserCode } from "#utils/user-code-boundary";

export class Runtime {
  static { EventFeedMixin.mixInto(this); }

  #setupFile;
  #testTimeout;

  constructor({ setupFile=null, testTimeout }={}) {
    this.#setupFile = setupFile;
    this.#testTimeout = testTimeout;
  }

  async run(runManifest) {
    if (this.#setupFile === null || await this.#loadSetupFile()) {
      await this.#runTests(runManifest);
    }
  }

  async #loadSetupFile() {
    let setupFile = this.#setupFile;
    this.#emit(RuntimeEvents.fileLoadStart(setupFile));

    try {
      await runJutestUserCode(() => import(pathToFileURL(setupFile)));
      return true;
    } catch(error) {
      this.#emit(RuntimeEvents.error(`Setup file ${setupFile} failed to load`, error));
      return false;
    }
  }

  async #runTests(runManifest) {
    let { testPlan, fileLoadDurations } = await loadTestPlan({
      runManifest,
      onLoadStart: file => this.#emit(RuntimeEvents.fileLoadStart(file)),
      onLoadError: (file, error) => this.#emit(RuntimeEvents.error(`File ${file} failed to load`, error)),
    });

    filterTestPlan(testPlan, runManifest);
    shuffleTestPlan(testPlan, runManifest);
    this.#emit(RuntimeEvents.testTreeReady(testPlan.testTree, fileLoadDurations));

    for (let rootNode of TestTree.findRoots(testPlan.testTree)) {
      await runTestNode(testPlan, rootNode, {
        onEvent: event => this.#emit(event),
        testTimeout: this.#testTimeout,
      });
    }
  }

  #emit(event) {
    EventFeedMixin.of(this).emit(event);
  }
}

function filterTestPlan(testPlan, runManifest) {
  let lineFilter = new LineFilter(testPlan, runManifest);
  let tagFilter = new TagFilter(runManifest);

  if (!lineFilter.isEmpty || !tagFilter.isEmpty) {
    testPlan.filterTests(node => lineFilter.appliesTo(node) ? lineFilter.matches(node) : tagFilter.matches(node.tags));
  }
}

function shuffleTestPlan(testPlan, { seed=null }) {
  if (seed !== null) {
    testPlan.shuffle({ seed });
  }
}
