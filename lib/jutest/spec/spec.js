export class Spec {
  constructor({ declaration, parent=null, index, sourceFile }) {
    this.declaration = declaration;
    this.parent = parent;
    this.index = index;
    this.sourceFile = sourceFile;
  }
}
