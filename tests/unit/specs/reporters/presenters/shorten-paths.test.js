import { jutest } from "jutest-stable";
import { shortenPaths } from "#reporters/presenters/shorten-paths";

let rootDir = '/project';

jutest.describe("shortenPaths", s => {
  s.test("replaces root directory with relative path", t => {
    t.equal(shortenPaths("/project/lib/user.js", { rootDir }), "./lib/user.js");
    t.equal(shortenPaths("at save (file:///project/lib/user.js:1:2)", { rootDir }), "at save (./lib/user.js:1:2)");
  });

  s.test("keeps paths outside of root directory", t => {
    t.equal(shortenPaths("at link (file:///project-2/index.js:5:6)", { rootDir }), "at link (/project-2/index.js:5:6)");
  });
});
