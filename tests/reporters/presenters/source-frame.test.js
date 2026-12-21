import { jutest } from "jutest";
import { findSourceFrame, parseVisibleFrames, presentFrame } from "#reporters/presenters/source-frame";

let rootDir = '/project';
let projectFrame = "at save (file:///project/lib/user.js:1:2)";
let dependencyFrame = "at query (file:///project/node_modules/db/index.js:3:4)";
let externalFrame = "at link (file:///other-project/index.js:5:6)";
let builtInFrame = "at JSON.parse (<anonymous>)";
let nodeFrame = "at new URL (node:internal/url:910:25)";

function parseFrames(frames) {
  return parseVisibleFrames(frames.map(frame => `    ${frame}`).join('\n'));
}

function findSourceText(frames) {
  return findSourceFrame(parseFrames(frames), { rootDir })?.text;
}

jutest.describe("source frame", s => {
  s.describe("parseVisibleFrames", s => {
    s.test("parses frames without node internals", t => {
      t.same(parseFrames([nodeFrame, builtInFrame, projectFrame]), [
        { text: builtInFrame, location: null },
        { text: projectFrame, location: { file: '/project/lib/user.js', line: 1, column: 2 } },
      ]);
    });
  });

  s.describe("findSourceFrame", s => {
    s.test("finds first frame of the project", t => {
      t.equal(findSourceText([builtInFrame, dependencyFrame, externalFrame, projectFrame]), projectFrame);
    });

    s.test("falls back to first frame with a file", t => {
      t.equal(findSourceText([builtInFrame, externalFrame, dependencyFrame]), externalFrame);
    });

    s.test("returns null if no frame has a file", t => {
      t.equal(findSourceFrame(parseFrames([builtInFrame]), { rootDir }), null);
    });
  });

  s.describe("presentFrame", s => {
    s.test("replaces root directory with relative path", t => {
      t.equal(presentFrame({ text: projectFrame }, { rootDir }), "at save (./lib/user.js:1:2)");
      t.equal(presentFrame({ text: externalFrame }, { rootDir }), "at link (/other-project/index.js:5:6)");
    });
  });
});
