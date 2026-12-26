import sinon from "sinon";
import { jutest } from "jutest-stable";
import { originalTimers } from "#utils/original-timers";

let realSetTimeout = setTimeout;

function waitForRealTime(duration) {
  return new Promise(resolve => realSetTimeout(resolve, duration));
}

jutest("originalTimers", s => {
  s.setup((_assigns, { onCleanup }) => {
    let fakeTimers = sinon.useFakeTimers();
    onCleanup(() => fakeTimers.restore());
  });

  s.test("runs timeouts while global timers are faked", async t => {
    let callback = sinon.spy();
    originalTimers.setTimeout(callback, 0);

    await waitForRealTime(10);

    t.equal(callback.callCount, 1);
  });

  s.test("clears timeouts while global timers are faked", async t => {
    let callback = sinon.spy();
    let timeout = originalTimers.setTimeout(callback, 0);

    originalTimers.clearTimeout(timeout);
    await waitForRealTime(10);

    t.equal(callback.callCount, 0);
  });

  s.test("measures real time while global timers are faked", async t => {
    let startedAt = originalTimers.now();
    await waitForRealTime(10);

    t.equal(originalTimers.now() > startedAt, true);
  });
});
