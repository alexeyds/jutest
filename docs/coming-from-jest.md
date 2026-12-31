# Coming from Jest or Vitest

| Jest | Jutest |
|---|---|
| global `describe`, `test`, `expect` | `import { jutest } from "jutest"`, there are no globals |
| `describe("name", () => {})` | `jutest("name", s => {})`, nested: `s.describe("name", s => {})` |
| `it`, `test` | `s.test("name", t => {})` |
| `beforeEach` with outer `let` variables | `s.setup(() => ({ user }))`, then `s.test("name", (t, { user }) => {})` |
| `afterEach` | `s.teardown()`, or `onCleanup` inside a setup |
| `beforeAll`, `afterAll` | not available |
| `expect(a).toBe(b)` | `t.equal(a, b)` |
| `expect(a).toEqual(b)` | `t.same(a, b)`, always strict |
| `expect(a).toContain(b)`, `toMatchObject` | `t.includes(a, b)` |
| `expect(a).toMatch(/b/)` | `t.match(a, /b/)`, regular expressions only |
| `expect(fn).toThrow("message")` | `t.throws(fn, "message")` |
| `await expect(promise).rejects.toThrow()` | `await t.async.rejects(promise)` |
| `test.skip`, `describe.skip` | `s.test.skip`, `s.describe.skip` |
| `test.only` | `jutest tests/cart.test.js:33` |
| `jest.fn()`, `jest.mock()` | not included, use a library such as [Sinon](https://sinonjs.org) |
| config file | your own [command](configuration.md) |
