import { runExamplesCli } from "jutest/cli";

await runExamplesCli({
  args: ["--filter", "checkout"],
  rootDir: import.meta.dirname,
  locations: ["examples"],
  setupFile: "setup.js",
});
