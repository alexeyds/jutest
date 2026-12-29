import { MutationRunResult } from "./mutation-run-result.js";

export class MutationRunResultBuilder {
  result = new MutationRunResult();

  addError(error) {
    this.result.errors.push(error);
  }

  addFileError(file, error) {
    this.#findOrAddFile(file).errors.push(error);
  }

  addCaseError(file, caseTitle, error) {
    this.#findOrAddCase(file, caseTitle).errors.push(error);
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
