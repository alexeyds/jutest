import { jutest } from "jutest";

jutest.test("hanging test", () => new Promise(() => {}));
