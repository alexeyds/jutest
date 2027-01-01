import { runMutationsCli } from "jutest/cli";
import { priceProjectDir } from "../support/price-project-dir.js";

await runMutationsCli({
  locations: ["mutations/invalid-override.txt"],
  testRunnerConfig: { rootDir: priceProjectDir },
});
