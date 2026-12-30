import sinon from "sinon";
import { PassThrough } from "stream";
import { styleText } from "util";
import { jutest } from "jutest-stable";
import { Output } from "#reporters/output";

function createStream(attributes) {
  return Object.assign(new PassThrough({ encoding: 'utf8' }), attributes);
}

function forceStyle(format, text) {
  return styleText(format, text, { validateStream: false });
}

jutest.describe("Output", s => {
  s.describe("::stderr", s => {
    s.test("creates output that writes to stderr", t => {
      let write = sinon.stub(process.stderr, 'write');

      try {
        Output.stderr().write("foo");
      } finally {
        write.restore();
      }

      t.same(write.args, [["foo"]]);
    });
  });

  s.describe("#write", s => {
    s.test("writes text to stream as is", t => {
      let stream = createStream();
      let output = new Output(stream);

      output.write("foo");
      output.write("bar\n");

      t.equal(stream.read(), "foobar\n");
    });
  });

  s.describe("#style", s => {
    s.test("styles text if stream supports colors", t => {
      let output = new Output(createStream({ isTTY: true, getColorDepth: () => 8 }));

      t.equal(output.style('red', "failed"), forceStyle('red', "failed"));
      t.equal(output.style(['bold', 'red'], "failed"), forceStyle(['bold', 'red'], "failed"));
    });

    s.test("returns plain text if stream is not a terminal", t => {
      let output = new Output(createStream());
      t.equal(output.style('red', "failed"), "failed");
    });

    s.test("returns plain text if terminal does not support colors", t => {
      let output = new Output(createStream({ isTTY: true, getColorDepth: () => 1 }));
      t.equal(output.style('red', "failed"), "failed");
    });
  });
});
