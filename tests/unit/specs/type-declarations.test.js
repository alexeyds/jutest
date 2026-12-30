import path from "path";
import { readFile } from "fs/promises";
import { pathToFileURL } from "url";
import { jutest } from "jutest-stable";

let rootDir = path.resolve(import.meta.dirname, '../../..');
let packageJson = JSON.parse(await readFile(path.join(rootDir, 'package.json'), 'utf8'));
let entryPoints = Object.values(packageJson.exports).filter(file => file.endsWith('.js'));
let libraryEntryPoints = entryPoints.filter(file => file.startsWith('./lib/'));

let EXPORTED_VALUE_PATTERN = /^export (?:let|class|function|namespace) (?<name>\w+)/gm;

function readDeclarations(entryPoint) {
  return readFile(path.join(rootDir, entryPoint.replace(/\.js$/, '.d.ts')), 'utf8');
}

async function listDeclaredValues(entryPoint) {
  let declarations = await readDeclarations(entryPoint);
  return [...declarations.matchAll(EXPORTED_VALUE_PATTERN)].map(({ groups }) => groups.name);
}

async function listExportedValues(entryPoint) {
  return Object.keys(await import(pathToFileURL(path.join(rootDir, entryPoint))));
}

jutest.describe("type declarations", s => {
  for (let entryPoint of entryPoints) {
    s.test(`exist for ${entryPoint}`, async t => {
      t.assert(await readDeclarations(entryPoint));
    });
  }

  for (let entryPoint of libraryEntryPoints) {
    s.test(`declare every value exported from ${entryPoint}`, async t => {
      let declaredValues = await listDeclaredValues(entryPoint);
      let exportedValues = await listExportedValues(entryPoint);

      t.same(declaredValues.sort(), exportedValues.sort());
    });
  }
});
