import { CallSite } from "#utils/call-site";
import { SpecScope } from "#jutest/spec-scope/index";
import { Spec } from "./spec.js";

export function specDeclarationApi({ onSpec }) {
  let test = createDeclaration({ buildSpec: Spec.test, onSpec });
  let describe = createDeclaration({ buildSpec: Spec.suite, onSpec });

  return { test, describe, xtest: test.skip, xdescribe: describe.skip };
}

function createDeclaration({ buildSpec, onSpec }) {
  let declare = createDeclare({ buildSpec, onSpec });

  return Object.assign(declare, {
    skip: createDeclare({ buildSpec, onSpec, presetTags: { skip: true } }),
    tdd: createDeclare({ buildSpec, onSpec, presetTags: { tdd: true } }),
  });
}

function createDeclare({ buildSpec, onSpec, presetTags={} }) {
  return function declare(name, ...tagsAndBody) {
    let { tags, body } = parseTagsAndBody(tagsAndBody);
    let callSite = new CallSite(declare);

    SpecScope.validateTags(tags, callSite);
    onSpec(buildSpec({ name, tags: { ...tags, ...presetTags }, body, callSite }));
  };
}

function parseTagsAndBody(tagsAndBody) {
  if (tagsAndBody.length > 1) {
    let [tags={}, body] = tagsAndBody;
    return { tags, body };
  }

  let [body] = tagsAndBody;
  return { tags: {}, body };
}
