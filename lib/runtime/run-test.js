import { Assertions } from "#assertions/index";

export async function runTest(testNode) {
  try {
    await testNode.spec.body(new Assertions());
    return { status: 'passed' };
  } catch(error) {
    return { status: 'failed', error };
  }
}
