import { jutest } from "jutest-stable";
import { Heartbeat } from "#test-run/runtime/worker-runtime/heartbeat";

jutest.describe("Heartbeat", s => {
  s.describe("#beat", s => {
    s.test("increases count", t => {
      let heartbeat = new Heartbeat();
      t.equal(heartbeat.count, 0);

      heartbeat.beat();
      t.equal(heartbeat.count, 1);
    });

    s.test("shares count between heartbeats with the same buffer", t => {
      let heartbeat = new Heartbeat();
      new Heartbeat(heartbeat.buffer).beat();

      t.equal(heartbeat.count, 1);
    });
  });
});
