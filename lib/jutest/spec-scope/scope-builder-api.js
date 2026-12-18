import { SpecScope } from "./spec-scope.js";

export function scopeBuilderApi({ onScope }) {
  function addName(name) {
    onScope(new SpecScope({ names: [name] }));
  }

  function addTags(tags) {
    onScope(new SpecScope({ tags }));
  }

  function setup(setupFunction) {
    onScope(new SpecScope({ setups: [setupFunction] }));
  }

  function teardown(teardownFunction) {
    onScope(new SpecScope({ teardowns: [teardownFunction] }));
  }

  return { addName, addTags, setup, teardown };
}
