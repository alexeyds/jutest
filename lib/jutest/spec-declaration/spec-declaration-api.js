import { CallSite } from "#utils/call-site";
import { SpecDeclaration } from "./spec-declaration.js";

export function specDeclarationApi({ onDeclaration }) {
  function test(name, ...tagsAndBody) {
    let { tags, body } = parseTagsAndBody(tagsAndBody);
    onDeclaration(SpecDeclaration.test({ name, tags, body, callSite: new CallSite(test) }));
  }

  function describe(name, ...tagsAndBody) {
    let { tags, body } = parseTagsAndBody(tagsAndBody);
    onDeclaration(SpecDeclaration.suite({ name, tags, body, callSite: new CallSite(describe) }));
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
