import inspector from "node:inspector";
import sinon from "sinon";
import { jutest } from "jutest-stable";
import { RuntimeEvents } from "#test-run/data/runtime-events";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";
import { Heartbeat } from "#test-run/runtime/worker-runtime/heartbeat";
import { RunProgress } from "#test-run/runtime/worker-runtime/run-progress";
import { WorkerWatchdog } from "#test-run/runtime/worker-runtime/worker-watchdog";

function buildNode({ type=TestNode.Types.test, tags={} }={}) {
  return { type, fullName: "some node", tags };
}

jutest.describe("WorkerWatchdog", s => {
  s.setup((_, { onCleanup }) => {
    let clock = sinon.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    let debuggerUrl = sinon.stub(inspector, 'url').returns(undefined);
    let heartbeat = new Heartbeat();
    let runProgress = new RunProgress();
    let onHang = sinon.spy();

    let startWatchdog = config => {
      let watchdog = new WorkerWatchdog({ heartbeat, runProgress, testTimeout: 1000, fileLoadTimeout: 5000, ...config });
      watchdog.start({ onHang });
      onCleanup(() => watchdog.stop());

      return watchdog;
    };

    let startRunningTests = config => {
      let watchdog = startWatchdog(config);
      runProgress.processRuntimeEvent(RuntimeEvents.testTreeReady(TestTree.empty(), {}));
      heartbeat.beat();

      return watchdog;
    };

    onCleanup(() => {
      clock.restore();
      debuggerUrl.restore();
    });

    return { clock, debuggerUrl, heartbeat, runProgress, onHang, startWatchdog, startRunningTests };
  });

  s.describe("#start", s => {
    s.test("reports hang once when heartbeat stops for longer than test timeout and grace period", (t, { clock, onHang, startRunningTests }) => {
      startRunningTests();

      clock.tick(2000);
      t.equal(onHang.callCount, 0);

      clock.tick(5000);
      t.same(onHang.args, [[{ timeout: 1000 }]]);
    });

    s.test("does not report hang while heartbeat continues", (t, { clock, heartbeat, onHang, startRunningTests }) => {
      startRunningTests();

      for (let second = 0; second < 10; second++) {
        clock.tick(1000);
        heartbeat.beat();
      }

      t.equal(onHang.callCount, 0);
    });

    s.test("waits for the first heartbeat", (t, { clock, onHang, startWatchdog }) => {
      startWatchdog();
      clock.tick(60_000);

      t.equal(onHang.callCount, 0);
    });

    s.test("uses file load timeout until test tree is ready", (t, { clock, heartbeat, onHang, startWatchdog }) => {
      startWatchdog();
      heartbeat.beat();

      clock.tick(6000);
      t.equal(onHang.callCount, 0);

      clock.tick(1000);
      t.same(onHang.args, [[{ timeout: 5000 }]]);
    });

    s.test("uses timeout of the running node", (t, { clock, runProgress, onHang, startRunningTests }) => {
      for (let type of [TestNode.Types.suite, TestNode.Types.test]) {
        let node = buildNode({ type, tags: { timeout: 3000 } });

        onHang.resetHistory();
        let watchdog = startRunningTests();
        runProgress.processRuntimeEvent(RuntimeEvents.nodeStart(node));

        clock.tick(4000);
        t.equal(onHang.callCount, 0);

        clock.tick(1000);
        t.same(onHang.args, [[{ timeout: 3000 }]]);

        watchdog.stop();
        runProgress.processRuntimeEvent(RuntimeEvents.nodeEnd({ node, status: 'passed' }));
      }
    });

    s.test("goes back to test timeout after node ends", (t, { clock, runProgress, onHang, startRunningTests }) => {
      let node = buildNode({ tags: { timeout: 3000 } });

      startRunningTests();
      runProgress.processRuntimeEvent(RuntimeEvents.nodeStart(node));
      runProgress.processRuntimeEvent(RuntimeEvents.nodeEnd({ node, status: 'passed' }));
      clock.tick(3000);

      t.same(onHang.args, [[{ timeout: 1000 }]]);
    });

    s.test("never reports running tests without a timeout", (t, { clock, onHang, startRunningTests }) => {
      startRunningTests({ testTimeout: undefined });
      clock.tick(60_000);

      t.equal(onHang.callCount, 0);
    });

    s.test("ignores missing heartbeats when debugger is active", (t, { clock, debuggerUrl, onHang, startRunningTests }) => {
      debuggerUrl.returns("ws://127.0.0.1:9229/some-id");
      startRunningTests();
      clock.tick(60_000);

      t.equal(onHang.callCount, 0);
    });
  });

  s.describe("#registerActivity", s => {
    s.test("restarts waiting for heartbeat", (t, { clock, onHang, startRunningTests }) => {
      let watchdog = startRunningTests();

      for (let second = 0; second < 10; second++) {
        clock.tick(1000);
        watchdog.registerActivity();
      }

      t.equal(onHang.callCount, 0);
    });
  });

  s.describe("#stop", s => {
    s.test("stops checking heartbeat", (t, { clock, onHang, startRunningTests }) => {
      startRunningTests().stop();
      clock.tick(60_000);

      t.equal(onHang.callCount, 0);
    });
  });
});
