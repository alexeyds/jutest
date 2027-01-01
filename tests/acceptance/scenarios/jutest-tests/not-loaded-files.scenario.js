import { runCli } from "jutest/cli";
import { cartProjectDir } from "../support/cart-project-dir.js";

await runCli({
  locations: ["tests/cart.test.js", "tests/not-loaded"],
  order: "defined",
  rootDir: cartProjectDir,
  runCommand: "yarn test",
});
