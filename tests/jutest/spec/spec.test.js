import { jutest } from "jutest";
import { Spec } from "#jutest/spec/index";
import { SpecDeclaration } from "#jutest/spec-declaration/index";

jutest.describe("Spec", s => {
  s.describe("#constructor", s => {
    s.test("assigns given fields", t => {
      let parent = new Spec({ declaration: SpecDeclaration.suite({ name: "my suite" }), index: 0, sourceFile: "/my.test.js" });
      let declaration = SpecDeclaration.test({ name: "my test" });
      let spec = new Spec({ declaration, parent, index: 2, sourceFile: "/my.test.js" });

      t.equal(spec.declaration, declaration);
      t.equal(spec.parent, parent);
      t.equal(spec.index, 2);
      t.equal(spec.sourceFile, "/my.test.js");
    });

    s.test("defaults to no parent", t => {
      let spec = new Spec({ declaration: SpecDeclaration.test({ name: "my test" }), index: 0, sourceFile: "/my.test.js" });

      t.equal(spec.parent, null);
    });
  });
});
