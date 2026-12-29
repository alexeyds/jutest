import { setTimeout as wait } from "node:timers/promises";
import { jutest } from "jutest";

jutest.test("logging test", async () => {
  for (let batch = 0; batch < 3; batch++) {
    for (let line = 0; line < 500; line++) {
      console.log(`batch ${batch} line ${line}`);
    }

    await wait(1);
  }

  console.log("last line");
});
