import path from "path";
import { buildSourceOverrides } from "./build-source-overrides.js";
import { CaseValidationError } from "./case-validation-error.js";
import { parseCase } from "./parse-case.js";
import { splitCases } from "./split-cases.js";

export let MutationCase = {
  async init(text, { rootDir }) {
    let cases = [];
    let problems = [];

    for (let caseLines of splitCases(text)) {
      try {
        cases.push(await initCase(caseLines, { rootDir }));
      } catch(error) {
        if (!(error instanceof CaseValidationError)) {
          throw error;
        }

        problems.push(`- ${describeCase(caseLines)}: ${error.message}`);
      }
    }

    if (problems.length > 0) {
      throw new CaseValidationError(["Some mutation cases are invalid:", ...problems].join('\n'));
    }

    if (cases.length === 0) {
      throw new CaseValidationError("No mutation cases were given");
    }

    return cases;
  },

  listTestFiles({ tests }) {
    return [...new Set(tests.map(({ file }) => file))];
  },
};

async function initCase(caseLines, { rootDir }) {
  let { title, mutations, tests } = parseCase(caseLines);
  let resolveFile = entry => ({ ...entry, file: path.resolve(rootDir, entry.file) });
  let resolvedMutations = mutations.map(resolveFile);

  return {
    title,
    mutations: resolvedMutations,
    tests: tests.map(resolveFile),
    sourceOverrides: await buildSourceOverrides(resolvedMutations),
  };
}

function describeCase({ title, lineNumber }) {
  return title === null ? `Line ${lineNumber}` : `"${title}"`;
}
