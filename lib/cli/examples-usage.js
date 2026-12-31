export function presentExamplesUsage({ runCommand='jutest run-examples' }={}) {
  return `Runs examples: scripts that show how the code is used. Their output isn't checked.

Usage:

${runCommand} [options] [words]

Words choose examples by any part of their path, all of them have to match:
  cart                            all examples with "cart" in their path
  cart discount                   the ones with both words
  examples/cart.example.js        a single file

If only one example matches, it's run right away. Otherwise they are listed,
and can be picked and run one by one if the command is used in a terminal.

Options:
  -h, --help   show this message

Exit code is the one of the example if only one matches, and 1 if none do.
`;
}
