import { runMutationsCli } from "jutest/cli";
import { priceProjectDir } from "../support/price-project-dir.js";

await runMutationsCli({
  locations: ["mutations/noticed.txt"],
  testRunnerConfig: { rootDir: priceProjectDir },
});
