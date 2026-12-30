import { MutationFileResult } from "./mutation-file-result.js";
import { MutationRunResult } from "./mutation-run-result.js";

export class MutationRunResultBuilder {
  result = new MutationRunResult();

  addErrors(errors) {
    this.result.errors.push(...errors.map(buildError));
  }

  setBaselineRunResult(runResult) {
    this.result.baselineRunResult = runResult;
  }

  addCaseResult(caseResult) {
    this.#findOrAddFile(caseResult.file).caseResults.push(caseResult);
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
}

function buildError({ file=null, lineNumber=null, caseTitle=null, message }) {
  return { file, lineNumber, caseTitle, message };
}
