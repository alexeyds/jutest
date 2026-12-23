import { RuntimeEvents } from "#runtime/runtime-events";
import { TestNodeResult } from "#runtime/test-node-result";

export class RunProgress {
  isLoading = true;
  #openNodes = [];

  get currentNode() {
    return this.#openNodes.at(-1)?.node ?? null;
  }

  processRuntimeEvent({ type, payload }) {
    switch (type) {
      case RuntimeEvents.Types.testTreeReady:
        this.isLoading = false;
        break;
      case RuntimeEvents.Types.nodeStart:
        this.#openNodes.push({ node: payload.node, startedAt: performance.now() });
        break;
      case RuntimeEvents.Types.nodeEnd:
        this.#openNodes.pop();
        break;
    }
  }

  buildInterruptionEvents({ reason, cause=null }) {
    return [
      ...this.#failOpenNodes(reason),
      RuntimeEvents.error(`${reason} ${this.#describeStage()}`, cause),
    ];
  }

  #failOpenNodes(reason) {
    let { currentNode } = this;

    return this.#openNodes.toReversed().map(({ node, startedAt }) => {
      let errors = node === currentNode ? [buildInterruptionError(node, reason)] : [];
      let duration = performance.now() - startedAt;

      return RuntimeEvents.nodeEnd(TestNodeResult.failed(node, { errors, duration }));
    });
  }

  #describeStage() {
    if (this.isLoading) {
      return "while loading test files";
    } else if (this.currentNode) {
      return `while running "${this.currentNode.fullName}"`;
    } else {
      return "before finishing the run";
    }
  }
}

function buildInterruptionError({ type, location }, reason) {
  let error = new Error(`${reason} while running this ${type}`);
  let frames = location ? [`    at ${location.file}:${location.line}:${location.column}`] : [];
  error.stack = [error.toString(), ...frames].join('\n');

  return error;
}
