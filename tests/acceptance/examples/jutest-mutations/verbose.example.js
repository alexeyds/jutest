import { runMutationsCli } from "jutest/cli";
import { priceProjectDir } from "../support/price-project-dir.js";

await runMutationsCli({
  locations: ["mutations/long-lists.txt"],
  verbose: true,
  testRunnerConfig: { rootDir: priceProjectDir },
});
