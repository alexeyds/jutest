import { SpecScope } from "#jutest/spec-scope/index";

let TestNodeTypes = {
  file: 'file',
  suite: 'suite',
  test: 'test',
};

export class TestNode {
  static Types = TestNodeTypes;

  static file(file) {
    return new TestNode({ type: TestNodeTypes.file, id: file, file });
  }

  constructor({ type, id, file, spec=null, parent=null }) {
    this.type = type;
    this.id = id;
    this.file = file;
    this.spec = spec;
    this.parent = parent;
    this.scope = resolveScope({ spec, parent });
    this.children = [];
  }

  get label() {
    return this.spec ? this.spec.name : this.file;
  }

  get location() {
    return this.spec?.callSite.location ?? null;
  }

  addChildSpec(spec) {
    let child = new TestNode({
      type: spec.isTest() ? TestNodeTypes.test : TestNodeTypes.suite,
      id: `${this.id}#${this.children.length}`,
      file: this.file,
      spec,
      parent: this,
    });

    this.children.push(child);
    return child;
  }

  isFile() {
    return this.type === TestNodeTypes.file;
  }

  isSuite() {
    return this.type === TestNodeTypes.suite;
  }

  isTest() {
    return this.type === TestNodeTypes.test;
  }
}

function resolveScope({ spec, parent }) {
  let inheritedScope = parent?.scope ?? SpecScope.empty();
  return spec ? inheritedScope.extend(spec.scope) : inheritedScope;
}
