import path from "path";

export class PathFilter {
  #includePatterns;
  #excludePatterns;

  constructor({ rootDir, includePatterns, excludePaths }) {
    this.#includePatterns = includePatterns.map(p => new PathPattern(p, { rootDir }));
    this.#excludePatterns = excludePaths.map(p => new PathPattern(p, { rootDir }));
  }

  isIncludedFile(filePath) {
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
  #rootDir;
  #matchesDirectoriesOnly;
  #matchesNameOnly;

  constructor(pattern, { rootDir }) {
    let normalizedPattern = pattern.replace(/^\.\//, '');

    this.#matchesDirectoriesOnly = normalizedPattern.endsWith('/');
    this.#glob = normalizedPattern.replace(/\/$/, '');
    this.#matchesNameOnly = !this.#glob.includes('/');
    this.#rootDir = rootDir;
  }

  matches(entryPath, { isDirectory }) {
    if (this.#matchesDirectoriesOnly && !isDirectory) {
      return false;
    }

    let matchedPath = this.#matchesNameOnly ? path.basename(entryPath) : path.relative(this.#rootDir, entryPath);
    return path.matchesGlob(matchedPath, this.#glob);
  }
}
