import path from "path";
import { jutest } from "jutest-stable";
import { FileDiscovery } from "#test-run/file-discovery/index";

let rootDir = path.join(import.meta.dirname, "fixtures");
let firstFile = path.join(rootDir, "first.txt");
let helperFile = path.join(rootDir, "helper.js");
let ignoredFile = path.join(rootDir, "ignored/ignored.txt");
let nestedFile = path.join(rootDir, "nested/second.txt");

function runDiscovery(locations, { includeFilePatterns=["*.txt"], excludePaths=[] }={}) {
  return FileDiscovery.run({ rootDir, locations, includeFilePatterns, excludePaths });
}

async function discover(locations, options) {
  let { value } = await runDiscovery(locations, options);
  return value;
}

async function discoverErrors(locations, options) {
  let { errors } = await runDiscovery(locations, options);
  return errors;
}

async function discoverPaths(locations, options) {
  let files = await discover(locations, options);
  return files.map(({ file }) => file);
}

jutest.describe("FileDiscovery.run", s => {
  s.describe("locations", s => {
    s.test("can be files", async t => {
      t.same(await discover([nestedFile]), [{ file: nestedFile, lines: [] }]);
    });

    s.test("can be directories, which are searched recursively", async t => {
      t.same(await discoverPaths([rootDir]), [firstFile, ignoredFile, nestedFile]);
    });

    s.test("are resolved from root directory", async t => {
      t.same(await discoverPaths(["nested", "first.txt"]), [firstFile, nestedFile]);
    });

    s.test("can overlap", async t => {
      t.same(await discoverPaths([nestedFile, rootDir]), [firstFile, ignoredFile, nestedFile]);
    });
  });

  s.describe("line numbers", s => {
    s.test("are returned with their file", async t => {
      t.same(await discover(["first.txt:4,12", "nested"]), [
        { file: firstFile, lines: [4, 12] },
        { file: nestedFile, lines: [] },
      ]);
    });

    s.test("are combined when locations overlap", async t => {
      t.same(await discover(["first.txt:4", `${firstFile}:12`]), [{ file: firstFile, lines: [4, 12] }]);
    });
  });

  s.describe("errors", s => {
    s.test("are returned when no locations are given", async t => {
      t.same(await discoverErrors([]), ["No locations were given"]);
    });

    s.test("are returned when there are no files in given locations", async t => {
      t.same(await discoverErrors(["nested", "ignored"], { includeFilePatterns: ["*.js"] }), [
        "No files were found in nested, ignored",
      ]);
    });

    s.test("include locations that don't exist", async t => {
      t.same(await discoverErrors(["missing.txt"]), [`Can't read ${path.join(rootDir, "missing.txt")} (ENOENT)`]);
    });

    s.test("include line numbers of directories", async t => {
      t.same(await discoverErrors(["nested:4"]), [
        `Line numbers can only be used with files, but ${path.join(rootDir, "nested")} is a directory`,
      ]);
    });

    s.test("are returned for all invalid locations", async t => {
      t.same(await discoverErrors(["missing.txt", "first.txt", "other.txt"]), [
        `Can't read ${path.join(rootDir, "missing.txt")} (ENOENT)`,
        `Can't read ${path.join(rootDir, "other.txt")} (ENOENT)`,
      ]);
    });
  });

  s.describe("patterns", s => {
    s.test("choose which files to include from directories", async t => {
      t.same(await discoverPaths([rootDir], { includeFilePatterns: ["helper.js"] }), [helperFile]);
    });

    s.test("exclude files and directories", async t => {
      t.same(await discoverPaths([rootDir], { excludePaths: ["ignored", "nested/second.txt"] }), [firstFile]);
    });

    s.test("don't apply to explicitly given files", async t => {
      t.same(await discoverPaths([helperFile], { excludePaths: ["helper.js"] }), [helperFile]);
    });

    s.test("don't exclude explicitly given directories", async t => {
      t.same(await discoverPaths(["ignored"], { excludePaths: ["ignored"] }), [ignoredFile]);
    });
  });
});

jutest.describe("FileDiscovery.combine", s => {
  s.test("returns different files sorted by path", t => {
    let files = [{ file: "/b.js", lines: [4] }, { file: "/a.js", lines: [] }];
    t.same(FileDiscovery.combine(files), [{ file: "/a.js", lines: [] }, { file: "/b.js", lines: [4] }]);
  });

  s.test("joins lines of the same file without repeating them", t => {
    let files = [{ file: "/a.js", lines: [4, 12] }, { file: "/a.js", lines: [12, 20] }];
    t.same(FileDiscovery.combine(files), [{ file: "/a.js", lines: [4, 12, 20] }]);
  });

  s.test("ignores lines when the whole file is also included", t => {
    let wholeFile = { file: "/a.js", lines: [] };
    let fileWithLines = { file: "/a.js", lines: [4] };

    t.same(FileDiscovery.combine([wholeFile, fileWithLines]), [wholeFile]);
    t.same(FileDiscovery.combine([fileWithLines, wholeFile]), [wholeFile]);
  });
});
