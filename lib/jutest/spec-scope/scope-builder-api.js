import { SpecScope } from "./spec-scope.js";

export function scopeBuilderApi({ onDeclaration }) {
  function addName(name) {
    onDeclaration(new SpecScope({ names: [name] }));
  }

  function addTags(tags) {
    onDeclaration(new SpecScope({ tags }));
  }

  function setup(setupFunction) {
    onDeclaration(new SpecScope({ setups: [setupFunction] }));
  }

  function teardown(teardownFunction) {
    onDeclaration(new SpecScope({ teardowns: [teardownFunction] }));
  }

  return { addName, addTags, setup, teardown };
}
