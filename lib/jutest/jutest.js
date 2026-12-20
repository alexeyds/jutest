import { DeclarationCollector } from "#jutest/declaration-collector/index";
import { specDeclarationApi } from "#jutest/spec/index";

export class Jutest {
  constructor() {
    this.declarationCollector = new DeclarationCollector({
      closedMessage: "Top-level specs can only be added while their test file is being loaded by jutest. Use the suite body's argument to add specs inside a suite.",
    });

    Object.assign(this, specDeclarationApi({ onSpec: spec => this.declarationCollector.addSpec(spec) }));
  }
}
