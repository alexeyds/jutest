import { MutationRunResult } from "./mutation-run-result.js";

export class MutationRunResultBuilder {
  result = new MutationRunResult();

  addErrors(errors) {
    this.result.errors.push(...errors);
  }

  addFileErrors(file, errors) {
    this.#findOrAddFile(file).errors.push(...errors);
  }

  addCaseErrors(file, caseTitle, errors) {
    this.#findOrAddCase(file, caseTitle).errors.push(...errors);
  }

  setBaselineRunResult(runResult) {
    this.result.baselineRunResult = runResult;
  }

  addCaseResult(mutationCase, runResult) {
    let { file, title } = mutationCase;
    this.#findOrAddCase(file, title).caseResult = { case: mutationCase, runResult };
  }

  #findOrAddFile(file) {
    let { files } = this.result;
    let fileEntry = files.find(entry => entry.file === file);

    if (!fileEntry) {
      fileEntry = { file, errors: [], cases: [] };
      files.push(fileEntry);
    }

    return fileEntry;
  }

  #findOrAddCase(file, caseTitle) {
    let { cases } = this.#findOrAddFile(file);
    let caseEntry = cases.find(({ title }) => title === caseTitle);

    if (!caseEntry) {
      caseEntry = { title: caseTitle, errors: [], caseResult: null };
      cases.push(caseEntry);
    }

    return caseEntry;
  }
}
