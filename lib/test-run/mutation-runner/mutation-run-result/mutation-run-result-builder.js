import { MutationFileResult } from "./mutation-file-result.js";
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

  addCaseResult(caseResult) {
    let { file, title } = caseResult;
    this.#findOrAddCase(file, title).caseResult = caseResult;
  }

  #findOrAddFile(file) {
    let { files } = this.result;
    let fileResult = files.find(result => result.file === file);

    if (!fileResult) {
      fileResult = new MutationFileResult({ file });
      files.push(fileResult);
    }

    return fileResult;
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
