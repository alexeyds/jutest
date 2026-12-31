import { jutest } from "jutest";

let order = {
  id: 1,
  status: "paid",
  customer: { name: "John", address: { city: "Berlin", street: "Main street" } },
  items: [{ name: "book", price: 10, quantity: 1 }, { name: "pen", price: 2, quantity: 3 }],
};

jutest("Failed assertions", s => {
  s.test("assert", t => {
    t.assert(order.discount);
  });

  s.test("equal", t => {
    t.equal(order.status, "pending");
  });

  s.test("equal with multiline strings", t => {
    t.equal("book: 10\npen: 6\ntotal: 16", "book: 10\npen: 2\ntotal: 12");
  });

  s.test("notEqual", t => {
    t.notEqual(order.status, "paid");
  });

  s.test("same", t => {
    t.same(order, { ...order, customer: { name: "John", address: { city: "Paris", street: "Main street" } } });
  });

  s.test("includes", t => {
    t.includes(order.items, { name: "book" });
  });

  s.test("match", t => {
    t.match(order.status, /^p.*g$/);
  });

  s.test("throws without an error", t => {
    t.throws(() => order.status, "not found");
  });

  s.test("throws with a different error", t => {
    t.throws(() => order.payment.receipt, "not found");
  });

  s.test("rejects", async t => {
    await t.async.rejects(Promise.reject(new Error("connection lost")), "not found");
  });

  s.test("passesEventually", async t => {
    await t.async.passesEventually(() => t.equal(order.status, "delivered"), { timeout: 50 });
  });

  s.test("fail", t => {
    t.fail("orders can't be delivered yet");
  });
});
