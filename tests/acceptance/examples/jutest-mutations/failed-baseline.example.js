import { runMutationsCli } from "jutest/cli";
import { priceProjectDir } from "../support/price-project-dir.js";

await runMutationsCli({
  locations: ["mutations/failed-baseline.txt"],
  testRunnerConfig: { rootDir: priceProjectDir },
});
