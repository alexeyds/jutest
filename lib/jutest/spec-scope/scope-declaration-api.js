import { CallSite } from "#utils/call-site";
import { SpecScope } from "./spec-scope.js";

export function scopeDeclarationApi({ onScope }) {
  function addName(name) {
    onScope(new SpecScope({ names: [name] }), new CallSite(addName));
  }

  function addTags(tags) {
    onScope(new SpecScope({ tags }), new CallSite(addTags));
  }

  function setup(setupFunction) {
    onScope(new SpecScope({ setups: [setupFunction] }), new CallSite(setup));
  }

  function teardown(teardownFunction) {
    onScope(new SpecScope({ teardowns: [teardownFunction] }), new CallSite(teardown));
  }

  return { addName, addTags, setup, teardown };
}
