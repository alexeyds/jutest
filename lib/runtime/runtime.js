import { EventFeedMixin } from "#utils/event-feed";
import { runTestNode } from "#runtime/run-test-node/index";
import { LineFilter } from "#runtime/line-filter";
import { RuntimeEvents } from "#runtime/runtime-events";
import { TagFilter } from "#runtime/tag-filter";
import { loadTestPlan } from "#runtime/test-plan/index";
import { TestTree } from "#runtime/test-tree/index";

export class Runtime {
  static { EventFeedMixin.mixInto(this); }

  #testTimeout;

  constructor({ testTimeout }={}) {
    this.#testTimeout = testTimeout;
  }

  async run(runManifest) {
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
