import { EventFeedMixin } from "#utils/event-feed";
import { runTestNode } from "#runtime/run-test-node/index";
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

    let tagFilter = new TagFilter(runManifest);

    if (!tagFilter.isEmpty) {
      testPlan.filterTests(({ tags }) => tagFilter.matches(tags));
    }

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
