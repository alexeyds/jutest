import path from "path";
import { FileDiscovery } from "#file-discovery/index";
import { parseLocation } from "#file-discovery/parse-location";
import { Result } from "#utils/result";
import { filterScenarios } from "./filter-scenarios.js";

let EXTENSION_PATTERN = /(\.scenario)?\.\w+$/;

export function findScenarios({ rootDir, locations, includeFilePatterns, excludePaths, filters }) {
  return Result.run(async unwrap => {
    let files = unwrap(await FileDiscovery.run({ rootDir, locations, includeFilePatterns, excludePaths }));
    let locationPaths = locations.map(location => path.resolve(rootDir, parseLocation(location).path));
    let scenarios = files.map(({ file }) => buildScenario(file, { rootDir, locationPaths }));
    let matchingScenarios = filterScenarios(scenarios, filters);

    if (matchingScenarios.length === 0) {
      unwrap(Result.failure([`No scenarios match "${filters.join(' ')}"`]));
    }

    return matchingScenarios;
  });
}

function buildScenario(file, { rootDir, locationPaths }) {
  let pathFromRoot = path.relative(rootDir, file);
  let pathInLocation = removeExtension(findPathInOutermostLocation(file, locationPaths));
  let name = locationPaths.length === 1 ? pathInLocation : removeExtension(pathFromRoot);

  return { name, pathInLocation, path: pathFromRoot };
}

function findPathInOutermostLocation(file, locationPaths) {
  let [outermostLocation] = locationPaths
    .filter(locationPath => isInLocation(file, locationPath))
    .sort((one, other) => one.length - other.length);

  return path.relative(outermostLocation, file) || path.basename(file);
}

function isInLocation(file, locationPath) {
  let [firstSegment] = path.relative(locationPath, file).split(path.sep);
  return firstSegment !== '..';
}

function removeExtension(filePath) {
  return filePath.replace(EXTENSION_PATTERN, '');
}
