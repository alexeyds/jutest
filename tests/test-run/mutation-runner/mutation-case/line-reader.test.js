import { jutest } from "jutest-stable";
import { LineReader } from "#test-run/mutation-runner/mutation-case/line-reader";
import { Markers } from "#test-run/mutation-runner/mutation-case/markers";

jutest.describe("LineReader", s => {
  s.describe("#readNextContent", s => {
    s.test("returns trimmed lines and skips empty ones", t => {
      let reader = new LineReader(["", "  one  ", "   ", "two", ""]);

      t.equal(reader.readNextContent(), "one");
      t.equal(reader.lineNumber, 2);
      t.equal(reader.readNextContent(), "two");
      t.equal(reader.lineNumber, 4);
      t.equal(reader.readNextContent(), null);
    });
  });

  s.describe("#lineNumber", s => {
    s.test("counts lines after the preceding one", t => {
      let reader = new LineReader(["one", "two"], { precedingLineNumber: 10 });
      reader.readNextContent();

      t.equal(reader.lineNumber, 11);
    });
  });

  s.describe("#readUntilMarker", s => {
    s.test("returns untouched text before the marker and continues after it", t => {
      let reader = new LineReader(["  one", "", "  two", "=======", "three"]);

      t.equal(reader.readUntilMarker(Markers.divider), "  one\n\n  two");
      t.equal(reader.readNextContent(), "three");
    });

    s.test("returns empty text when marker comes first", t => {
      t.equal(new LineReader(["======="]).readUntilMarker(Markers.divider), "");
    });

    s.test("returns null when there is no marker ahead", t => {
      let reader = new LineReader(["one"]);

      t.equal(reader.readUntilMarker(Markers.divider), null);
      t.equal(reader.readNextContent(), "one");
    });

    s.test("returns null when another marker comes first", t => {
      let reader = new LineReader(["one", ">>>>>>> REPLACE", "======="]);
      t.equal(reader.readUntilMarker(Markers.divider), null);
    });
  });
});
