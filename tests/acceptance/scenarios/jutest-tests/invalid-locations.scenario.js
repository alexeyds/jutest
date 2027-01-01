import { runCli } from "jutest/cli";
import { cartProjectDir } from "../support/cart-project-dir.js";

await runCli({
  locations: ["tests/cart.test.js", "tests/deleted.test.js"],
  rootDir: cartProjectDir,
  runCommand: "yarn test",
});
