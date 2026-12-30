import { jutest } from "jutest";

let openCarts = new Set();

class Cart {
  items = [];

  add(item) {
    if (item.price < 0) {
      throw new Error("Price can't be negative");
    }

    this.items.push(item);
  }

  get total() {
    return this.items.reduce((total, { price }) => total + price, 0);
  }

  async checkout() {
    if (this.items.length === 0) {
      throw new Error("Cart is empty");
    }

    return "paid";
  }
}

let cartJutest = jutest.configureNewInstance(s => {
  s.setup((_assigns, { onCleanup }) => {
    let cart = new Cart();
    openCarts.add(cart);
    onCleanup(() => openCarts.delete(cart));

    return { cart };
  });

  s.assertBeforeTest(t => {
    t.equal(openCarts.size, 1);
  });
});

cartJutest("Cart", s => {
  s.describe("#add", s => {
    s.test("adds item", (t, { cart }) => {
      cart.add({ name: "book", price: 10 });
      t.same(cart.items, [{ name: "book", price: 10 }]);
    });

    s.test("rejects negative prices", (t, { cart }) => {
      t.throws(() => cart.add({ name: "book", price: -1 }), "Price can't be negative");
    });
  });

  s.describe("#total", s => {
    s.setup(({ cart }, { tags }) => {
      cart.add({ name: "book", price: tags.price ?? 10 });
    });

    s.test("returns price of the item", (t, { cart }) => {
      t.equal(cart.total, 10);
    });

    s.test("uses price from tags", { price: 5 }, (t, { cart }) => {
      t.equal(cart.total, 5);
    });

    s.test("fails on purpose", (t, { cart }) => {
      t.equal(cart.total, 11);
    });

    s.test.skip("applies discount", t => {
      t.fail();
    });
  });

  s.describe("#checkout", s => {
    s.test("rejects empty carts", async (t, { cart }) => {
      await t.async.rejects(cart.checkout(), "Cart is empty");
    });

    s.test("fails on purpose when it doesn't reject", async (t, { cart }) => {
      cart.add({ name: "book", price: 10 });
      await t.async.rejects(cart.checkout());
    });
  });
});
