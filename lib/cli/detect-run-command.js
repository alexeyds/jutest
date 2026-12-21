import path from "path";

let PACKAGE_BIN_DIRECTORY = path.join('node_modules', '.bin');

export function detectRunCommand({
  scriptPath=process.argv[1],
  currentDirectory=process.cwd(),
  packageManager=process.env.npm_config_user_agent,
}={}) {
  if (!scriptPath) {
    return undefined;
  }

  let scriptName = path.basename(scriptPath);
  let relativePath = path.relative(currentDirectory, scriptPath);

  if (path.dirname(scriptPath).endsWith(PACKAGE_BIN_DIRECTORY)) {
    return `${packageManager?.startsWith('yarn') ? 'yarn' : 'npx'} ${scriptName}`;
  } else if (relativePath.startsWith('..')) {
    return scriptName;
  } else {
    return relativePath.includes(path.sep) ? relativePath : `.${path.sep}${relativePath}`;
  }
}
