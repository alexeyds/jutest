import { runMutationsCli } from "jutest/cli";
import { priceProjectDir } from "../support/price-project-dir.js";

await runMutationsCli({
  locations: ["mutations/not-noticed.txt:20"],
  testRunnerConfig: { rootDir: priceProjectDir },
});
