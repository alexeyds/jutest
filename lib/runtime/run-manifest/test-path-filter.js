import path from "path";

export class TestPathFilter {
  #includePatterns;
  #excludePatterns;

  constructor({ includeTestFilePatterns, excludeTestPaths, cwd=process.cwd() }) {
    this.#includePatterns = includeTestFilePatterns.map(p => new PathPattern(p, { cwd }));
    this.#excludePatterns = excludeTestPaths.map(p => new PathPattern(p, { cwd }));
  }

  isTestFile(filePath) {
    return (
      this.#includePatterns.some(p => p.matches(filePath, { isDirectory: false })) &&
      !this.#excludePatterns.some(p => p.matches(filePath, { isDirectory: false }))
    );
  }

  isSearchableDirectory(directoryPath) {
    return !this.#excludePatterns.some(p => p.matches(directoryPath, { isDirectory: true }));
  }
}

class PathPattern {
  #glob;
  #cwd;
  #matchesDirectoriesOnly;
  #matchesNameOnly;

  constructor(pattern, { cwd }) {
    let normalizedPattern = pattern.replace(/^\.\//, '');

    this.#matchesDirectoriesOnly = normalizedPattern.endsWith('/');
    this.#glob = normalizedPattern.replace(/\/$/, '');
    this.#matchesNameOnly = !this.#glob.includes('/');
    this.#cwd = cwd;
  }

  matches(entryPath, { isDirectory }) {
    if (this.#matchesDirectoriesOnly && !isDirectory) {
      return false;
    }

    let matchedPath = this.#matchesNameOnly ? path.basename(entryPath) : path.relative(this.#cwd, entryPath);
    return path.matchesGlob(matchedPath, this.#glob);
  }
}
