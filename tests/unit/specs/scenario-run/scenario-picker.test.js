import { jutest } from "jutest-stable";
import { ScenarioPicker } from "#scenario-run/scenario-picker";
import { OutputMock } from "#tests/support/output-mock.js";

function buildPicker(names=["cart/checkout", "cart/empty", "price"]) {
  return new ScenarioPicker(names.map(name => ({ name, pathInLocation: name })));
}

function buildNames(count) {
  return Array.from({ length: count }, (_, index) => `scenario ${index + 1}`);
}

function present(picker, { columns=80, rows=40 }={}) {
  return picker.present({ columns, rows, output: new OutputMock() });
}

jutest("ScenarioPicker", s => {
  s.describe("selection", s => {
    s.test("starts with the first scenario", t => {
      t.equal(buildPicker().selectedScenario.name, "cart/checkout");
    });

    s.test("moves down and up", t => {
      let picker = buildPicker();

      picker.selectNext();
      picker.selectNext();
      t.equal(picker.selectedScenario.name, "price");

      picker.selectPrevious();
      t.equal(picker.selectedScenario.name, "cart/empty");
    });

    s.test("continues from the other end of the list", t => {
      let picker = buildPicker();

      picker.selectPrevious();
      t.equal(picker.selectedScenario.name, "price");

      picker.selectNext();
      t.equal(picker.selectedScenario.name, "cart/checkout");
    });
  });

  s.describe("filter", s => {
    s.test("selects the first scenario that matches all words", t => {
      let picker = buildPicker();
      picker.addToFilter("CART em");

      t.equal(picker.selectedScenario.name, "cart/empty");
    });

    s.test("selects nothing without matches", t => {
      let picker = buildPicker();
      picker.addToFilter("user");
      picker.selectNext();

      t.equal(picker.selectedScenario, null);
      t.includes(present(picker), "no matches");
    });

    s.test("can be shortened", t => {
      let picker = buildPicker();
      picker.addToFilter("px");
      picker.removeFromFilter();

      t.equal(picker.selectedScenario.name, "cart/empty");
    });
  });

  s.describe("#present", s => {
    s.test("shows filter, matching scenarios and selection", t => {
      let picker = buildPicker();
      picker.addToFilter("cart");
      picker.selectNext();

      t.equal(present(picker), [
        "Scenarios: cart█",
        "",
        "    cart/checkout",
        "  > cart/empty",
        "",
        "↑↓ select, Enter run, type to filter, Esc quit",
      ].join("\n"));
    });

    s.test("shows 10 scenarios around the selected one", t => {
      let picker = buildPicker(buildNames(30));
      Array.from({ length: 14 }, () => picker.selectNext());
      let text = present(picker);

      t.includes(text, "\n\n    scenario 10\n");
      t.includes(text, "  > scenario 15\n");
      t.includes(text, "    scenario 19\n\n");
      t.includes(text, "(20 more)");
    });

    s.test("shows fewer scenarios in a small terminal", t => {
      let text = present(buildPicker(), { rows: 7 });

      t.includes(text, "  > cart/checkout\n    cart/empty\n\n");
      t.includes(text, "(1 more)");
    });

    s.test("cuts long lines to keep them on one row", t => {
      let text = present(buildPicker(["cart/with-a-discount"]), { columns: 15 });
      t.includes(text, "\n  > cart/with-\n");
    });
  });
});
