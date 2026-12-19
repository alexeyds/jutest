import { CallSite } from "#utils/call-site";
import { Spec } from "./spec.js";

export function specDeclarationApi({ onSpec }) {
  function test(name, ...tagsAndBody) {
    let { tags, body } = parseTagsAndBody(tagsAndBody);
    onSpec(Spec.test({ name, tags, body, callSite: new CallSite(test) }));
  }

  function describe(name, ...tagsAndBody) {
    let { tags, body } = parseTagsAndBody(tagsAndBody);
    onSpec(Spec.suite({ name, tags, body, callSite: new CallSite(describe) }));
  }

  return { test, describe };
}

function parseTagsAndBody(tagsAndBody) {
  if (tagsAndBody.length > 1) {
    let [tags, body] = tagsAndBody;
    return { tags, body };
  }

  let [body] = tagsAndBody;
  return { tags: {}, body };
}
