export function presentMutationsUsage({ runCommand='jutest-mutations' }={}) {
  return `Checks that your tests fail when you deliberately break the code.
You write the mutations, there's no score.

Usage:

${runCommand} <<'EOF'
# tax is not added

Mutate: lib/price.js
<<<<<<< SEARCH
  return price + tax;
=======
  return price;
>>>>>>> REPLACE

Test: tests/price.test.js
- adds tax
EOF

Every case starts with a "# title" and needs at least one "Mutate:" and one "Test:" block, in any order:
- "Mutate:" takes a file and one or more search blocks. SEARCH text should match the file exactly once.
- "Test:" takes a file and one or more test names. Add names of the suites they are in, such as "#total adds tax", if a name is not unique.

You can pass multiple cases at once. Files on disk are never changed.
Exit code is 0 if all listed tests fail because of the mutations, and 1 otherwise.
`;
}
