export function presentScenariosUsage({ runCommand='jutest run-scenarios' }={}) {
  return `Runs scenarios: scripts that show how the code is used. Their output isn't checked.

Usage:

${runCommand} [options] [locations]

Locations are directories or files:
  scenarios                    all scenarios in the directory
  scenarios/cart.scenario.js   a single file

If only one scenario is found, it's run right away. Otherwise they are listed,
and can be picked and run one by one if the command is used in a terminal.

Options:
  --filter <text>   only include scenarios with this text in their path,
                    relative to the given location
  -h, --help        show this message

All words have to match, in any order. --filter can be used multiple times:
  --filter "cart discount"

Exit code is the one of the scenario if only one is found, and 1 if there are none.
`;
}
