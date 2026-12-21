#!/usr/bin/env node

import { runCli } from "#cli";

await runCli({ locationsToRun: process.argv.slice(2) });
