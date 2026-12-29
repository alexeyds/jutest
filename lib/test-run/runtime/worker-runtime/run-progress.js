import { RuntimeEvents } from "#test-run/data/runtime-events";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { TestNode } from "#test-run/data/test-tree/index";

export class RunProgress {
  isLoading = true;
  #loadingFile = null;
  #openNodes = [];

  get currentNode() {
    return this.#openNodes.at(-1)?.node ?? null;
  }

  processRuntimeEvent({ type, payload }) {
    switch (type) {
      case RuntimeEvents.Types.fileLoadStart:
        this.#loadingFile = payload.file;
        break;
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
    let error = buildErrorAt(this.#currentLocation, reason);

    return [
      ...this.#failOpenNodes(error),
      RuntimeEvents.error(`Run stopped ${this.#describeStage()}`, cause ?? error),
    ];
  }

  #failOpenNodes(error) {
    let { currentNode } = this;

    return this.#openNodes.toReversed().map(({ node, startedAt }) => {
      let errors = node === currentNode ? [error] : [];
      let duration = performance.now() - startedAt;

      return RuntimeEvents.nodeEnd(TestNodeResult.failed(node, { errors, duration }));
    });
  }

  get #currentLocation() {
    let { currentNode } = this;

    if (this.isLoading) {
      return this.#loadingFile;
    } else if (currentNode?.location) {
      let { file, line, column } = currentNode.location;
      return `${file}:${line}:${column}`;
    } else {
      return currentNode && TestNode.isFile(currentNode) ? currentNode.name : null;
    }
  }

  #describeStage() {
    if (this.isLoading) {
      return `while loading ${this.#loadingFile ?? 'test files'}`;
    } else if (this.currentNode) {
      return `while running "${this.currentNode.fullName}"`;
    } else {
      return "before finishing";
    }
  }
}

function buildErrorAt(location, message) {
  let error = new Error(message);
  let frames = location ? [`    at ${location}`] : [];
  error.stack = [error.toString(), ...frames].join('\n');

  return error;
}
