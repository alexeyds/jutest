import { runScenariosCli } from "jutest/cli";

await runScenariosCli({
  args: ["--filter", "checkout"],
  rootDir: import.meta.dirname,
  locations: ["scenarios"],
  setupFile: "setup.js",
});
