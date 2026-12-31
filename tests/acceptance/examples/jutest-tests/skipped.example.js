import { runCli } from "jutest/cli";
import { cartProjectDir } from "../support/cart-project-dir.js";

await runCli({
  locations: ["tests/skipped.test.js"],
  order: "defined",
  rootDir: cartProjectDir,
  runCommand: "yarn test",
});
