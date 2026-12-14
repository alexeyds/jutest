import { Assertions } from "#assertions";

export class Test {
  constructor(name, body) {
    this.name = name;
    this.body = body;
  }

  async run() {
    try {
      await this.body(new Assertions());
      return { status: 'passed' };
    } catch(error) {
      return { status: 'failed', error };
    }
  }
}
