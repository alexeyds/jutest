import { jutest } from "jutest-stable";
import { EventFeed, EventFeedMixin } from "#utils/event-feed";

function recordingListener() {
  let events = [];
  let listener = event => events.push(event);

  return { events, listener };
}

jutest.describe("EventFeed", s => {
  s.describe("#onEvent", s => {
    s.test("subscribes listener to emitted events", t => {
      let feed = new EventFeed();
      let { events, listener } = recordingListener();

      feed.onEvent(listener);
      feed.emit({ type: 'nodeStart' });
      feed.emit({ type: 'nodeEnd' });

      t.same(events, [{ type: 'nodeStart' }, { type: 'nodeEnd' }]);
    });

    s.test("subscribes the same listener only once", t => {
      let feed = new EventFeed();
      let { events, listener } = recordingListener();

      feed.onEvent(listener);
      feed.onEvent(listener);
      feed.emit({ type: 'nodeStart' });

      t.equal(events.length, 1);
    });
  });

  s.describe("#offEvent", s => {
    s.test("unsubscribes listener", t => {
      let feed = new EventFeed();
      let { events, listener } = recordingListener();

      feed.onEvent(listener);
      feed.offEvent(listener);
      feed.emit({ type: 'nodeStart' });

      t.same(events, []);
    });

    s.test("keeps other listeners subscribed", t => {
      let feed = new EventFeed();
      let first = recordingListener();
      let second = recordingListener();

      feed.onEvent(first.listener);
      feed.onEvent(second.listener);
      feed.offEvent(first.listener);
      feed.emit({ type: 'nodeStart' });

      t.same(first.events, []);
      t.same(second.events, [{ type: 'nodeStart' }]);
    });

    s.test("ignores listeners that are not subscribed", t => {
      let feed = new EventFeed();

      feed.offEvent(() => {});

      t.equal(feed.emit({ type: 'nodeStart' }), undefined);
    });
  });

  s.describe("#emit", s => {
    s.test("calls listeners synchronously in subscription order", t => {
      let feed = new EventFeed();
      let calls = [];

      feed.onEvent(() => calls.push('first'));
      feed.onEvent(() => calls.push('second'));
      feed.emit({ type: 'nodeStart' });

      t.same(calls, ['first', 'second']);
    });

    s.test("passes the same event object to every listener", t => {
      let feed = new EventFeed();
      let first = recordingListener();
      let second = recordingListener();
      let event = { type: 'nodeStart' };

      feed.onEvent(first.listener);
      feed.onEvent(second.listener);
      feed.emit(event);

      t.equal(first.events[0], event);
      t.equal(second.events[0], event);
    });

    s.test("does not wait for async listeners", t => {
      let feed = new EventFeed();

      feed.onEvent(async () => {});

      t.equal(feed.emit({ type: 'nodeStart' }), undefined);
    });
  });

  s.describe("#clear", s => {
    s.test("unsubscribes all listeners", t => {
      let feed = new EventFeed();
      let first = recordingListener();
      let second = recordingListener();

      feed.onEvent(first.listener);
      feed.onEvent(second.listener);
      feed.clear();
      feed.emit({ type: 'nodeStart' });

      t.same(first.events, []);
      t.same(second.events, []);
    });
  });
});

jutest.describe("EventFeedMixin", s => {
  class Runtime {
    static { EventFeedMixin.mixInto(this); }

    start() {
      EventFeedMixin.of(this).emit({ type: 'runStart' });
    }
  }

  s.test("exposes onEvent and offEvent on host", t => {
    let runtime = new Runtime();
    let { events, listener } = recordingListener();

    runtime.onEvent(listener);
    runtime.start();
    runtime.offEvent(listener);
    runtime.start();

    t.same(events, [{ type: 'runStart' }]);
  });

  s.test("does not expose emit and clear on host", t => {
    let runtime = new Runtime();

    t.equal('emit' in runtime, false);
    t.equal('clear' in runtime, false);
  });

  s.test("uses separate feed for each host", t => {
    let firstRuntime = new Runtime();
    let secondRuntime = new Runtime();
    let { events, listener } = recordingListener();

    firstRuntime.onEvent(listener);
    secondRuntime.start();

    t.same(events, []);
  });
});
