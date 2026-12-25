import { CallSite } from "#utils/call-site";
import { describeType } from "#utils/describe-type";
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
  });
}

function createDeclare({ buildSpec, onSpec, presetTags={} }) {
  return function declare(...args) {
    let { name, tags, body } = parseSpecArgs(args);
    let callSite = new CallSite(declare);

    SpecScope.validateTags(tags, callSite);
    validateBody(body, callSite);
    onSpec(buildSpec({ name, tags: { ...tags, ...presetTags }, body, callSite }));
  };
}

function parseSpecArgs(args) {
  let [name, ...tagsAndBody] = typeof args[0] === 'string' ? args : [undefined, ...args];
  let [tags={}, body=null] = typeof tagsAndBody[0] === 'function' ? [{}, tagsAndBody[0]] : tagsAndBody;

  return { name, tags, body };
}

function validateBody(body, callSite) {
  if (body !== null && typeof body !== 'function') {
    throw callSite.attachTo(new TypeError(`Body must be a function, got ${describeType(body)}`));
  }
}
