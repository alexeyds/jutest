export class Cart {
  items = [];

  add({ name, price, quantity=1 }) {
    if (price < 0) {
      throw new Error("Price can't be negative");
    }

    this.items.push({ name, price, quantity });
  }

  get total() {
    return this.items.reduce((total, { price, quantity }) => total + price * quantity, 0);
  }
}
