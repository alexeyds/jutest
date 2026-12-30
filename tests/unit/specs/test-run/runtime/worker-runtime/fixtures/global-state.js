import { jutest } from "jutest";

globalThis.leakedFromWorkerFixture = true;

jutest.test("test with global state", () => {});
