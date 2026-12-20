import { DeclarationCollector } from "#jutest/declaration-collector/index";
import { specDeclarationApi } from "#jutest/spec/index";

export let declarationCollector = new DeclarationCollector({ closedMessage: "file is not being loaded" });
export let fixtureJutest = specDeclarationApi({ onSpec: spec => declarationCollector.addSpec(spec) });
