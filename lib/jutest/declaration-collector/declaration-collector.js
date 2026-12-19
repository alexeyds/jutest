import { SpecScope } from "#jutest/spec-scope/index";

export class DeclarationCollector {
  #closedMessage;
  #specs = [];
  #scope = SpecScope.empty();
  #isOpen = false;

  constructor({ closedMessage }) {
    this.#closedMessage = closedMessage;
  }

  async collect(declare) {
    this.#open();

    try {
      await declare();
      return { specs: this.#specs, scope: this.#scope };
    } finally {
      this.#close();
    }
  }

  collectSync(declare) {
    this.#open();

    try {
      declare();
      return { specs: this.#specs, scope: this.#scope };
    } finally {
      this.#close();
    }
  }

  addSpec(spec) {
    this.#ensureOpen(spec.callSite);
    this.#specs.push(spec);
  }

  addScope(scope, callSite) {
    this.#ensureOpen(callSite);
    this.#scope = this.#scope.extend(scope);
  }

  #open() {
    if (this.#isOpen) {
      throw new Error("Declarations are already being collected");
    }

    this.#isOpen = true;
  }

  #close() {
    this.#specs = [];
    this.#scope = SpecScope.empty();
    this.#isOpen = false;
  }

  #ensureOpen(callSite) {
    if (!this.#isOpen) {
      throw callSite.attachTo(new Error(this.#closedMessage));
    }
  }
}
