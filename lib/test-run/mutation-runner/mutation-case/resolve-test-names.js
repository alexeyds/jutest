import { SpecScope } from "#jutest/spec-scope/index";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";

let MAX_SUGGESTIONS = 5;

export function resolveTestNames(tests, { testTree }) {
  let problems = [];

  let resolvedTests = tests.map(({ file, names }) => {
    let testNodes = findFileTests(testTree, file);
    let resolvedNames = names.map(name => {
      let fullNames = findFullNames(name, testNodes);

      if (fullNames.length !== 1) {
        problems.push(describeProblem(name, { file, fullNames, testNodes }));
      }

      return fullNames[0];
    });

    return { file, names: resolvedNames };
  });

  return { tests: resolvedTests, problems };
}

function findFileTests(testTree, file) {
  return TestTree.findDescendants(testTree, TestTree.findNode(testTree, file)).filter(TestNode.isTest);
}

function findFullNames(name, testNodes) {
  if (testNodes.some(({ fullName }) => fullName === name)) {
    return [name];
  }

  return uniqueFullNames(testNodes.filter(({ names }) => endsWithName(names, name)));
}

function endsWithName(names, name) {
  return names.some((_, index) => new SpecScope({ names: names.slice(index) }).name === name);
}

function uniqueFullNames(testNodes) {
  return [...new Set(testNodes.map(({ fullName }) => fullName))];
}

function describeProblem(name, { file, fullNames, testNodes }) {
  if (fullNames.length > 1) {
    return presentProblem(`"${name}" matches ${fullNames.length} tests in ${file}, use a longer name:`, fullNames);
  }

  let similarNames = findSimilarNames(name, uniqueFullNames(testNodes));

  return similarNames.length > 0
    ? presentProblem(`"${name}" was not found in ${file}, similar tests:`, similarNames)
    : `"${name}" was not found in ${file}`;
}

function presentProblem(message, names) {
  return [message, ...names.map(name => `    ${name}`)].join('\n');
}

function findSimilarNames(name, fullNames) {
  let words = splitWords(name);

  return fullNames
    .map(fullName => ({ fullName, sharedWordCount: words.intersection(splitWords(fullName)).size }))
    .filter(({ sharedWordCount }) => sharedWordCount > 0)
    .sort((a, b) => b.sharedWordCount - a.sharedWordCount)
    .slice(0, MAX_SUGGESTIONS)
    .map(({ fullName }) => fullName);
}

function splitWords(name) {
  return new Set(name.toLowerCase().match(/[\p{L}\p{N}]+/gu));
}
