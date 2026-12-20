import { CallSite } from "#utils/call-site";
import { SpecScope } from "#jutest/spec-scope/index";
import { Spec } from "./spec.js";

export function specDeclarationApi({ onSpec }) {
  function test(name, ...tagsAndBody) {
    let { tags, body } = parseTagsAndBody(tagsAndBody);
    let callSite = new CallSite(test);

    SpecScope.validateTags(tags, callSite);
    onSpec(Spec.test({ name, tags, body, callSite }));
  }

  function describe(name, ...tagsAndBody) {
    let { tags, body } = parseTagsAndBody(tagsAndBody);
    let callSite = new CallSite(describe);

    SpecScope.validateTags(tags, callSite);
    onSpec(Spec.suite({ name, tags, body, callSite }));
  }

  return { test, describe };
}

function parseTagsAndBody(tagsAndBody) {
  if (tagsAndBody.length > 1) {
    let [tags={}, body] = tagsAndBody;
    return { tags, body };
  }

  let [body] = tagsAndBody;
  return { tags: {}, body };
}
