import path from "path";
import { mkdir, mkdtemp, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";

let jutestUrl = import.meta.resolve("jutest");

export async function withGeneratedTestFiles({ fileCount, testsPerFile }, callback) {
  let rootDir = await mkdtemp(path.join(tmpdir(), "jutest-benchmark-"));

  try {
    await generateTestFiles(path.join(rootDir, "tests"), { fileCount, testsPerFile });
    await callback(rootDir);
  } finally {
    await rm(rootDir, { recursive: true });
  }
}

async function generateTestFiles(directory, { fileCount, testsPerFile }) {
  await mkdir(directory);

  let fileNames = Array.from({ length: fileCount }, (_, index) => `generated-${index}.test.mjs`);
  await Promise.all(fileNames.map(name => writeFile(path.join(directory, name), buildTestFile(testsPerFile))));
}

function buildTestFile(testCount) {
  return `
import { jutest } from ${JSON.stringify(jutestUrl)};

jutest("generated", s => {
  for (let number = 1; number <= ${testCount}; number++) {
    s.test("test " + number, t => t.equal(number, number));
  }
});
`;
}
