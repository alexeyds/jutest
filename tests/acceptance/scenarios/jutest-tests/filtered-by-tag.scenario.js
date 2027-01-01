import { runCli } from "jutest/cli";
import { cartProjectDir } from "../support/cart-project-dir.js";

await runCli({
  locations: ["tests/cart.test.js", "tests/checkout.test.js"],
  includeTags: { api: true },
  rootDir: cartProjectDir,
  runCommand: "yarn test",
});
