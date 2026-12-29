import { jutest } from "jutest";

jutest.test("other fast test", () => {});
jutest.test("other slow test", { slow: true }, () => {});
