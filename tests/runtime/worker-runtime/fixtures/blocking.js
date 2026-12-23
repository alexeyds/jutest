import { jutest } from "jutest";

jutest.test("test before blocking", () => {});

jutest.test("blocking test", () => {
  for (;;);
});
