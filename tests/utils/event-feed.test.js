import sinon from "sinon";
import { jutest } from "jutest-stable";
import { EventFeed, EventFeedMixin } from "#utils/event-feed";

jutest("EventFeed", s => {
  s.setup(() => {
    return { feed: new EventFeed(), listener: sinon.spy() };
  });

  s.describe("#emit", s => {
    s.test("passes event to all listeners", (t, { feed, listener }) => {
      let otherListener = sinon.spy();
      feed.onEvent(listener);
      feed.onEvent(otherListener);

      feed.emit("started");

      t.same(listener.args, [["started"]]);
      t.same(otherListener.args, [["started"]]);
    });
  });

  s.describe("#onEvent", s => {
    s.test("adds the same listener only once", (t, { feed, listener }) => {
      feed.onEvent(listener);
      feed.onEvent(listener);

      feed.emit("started");

      t.same(listener.args, [["started"]]);
    });
  });

  s.describe("#offEvent", s => {
    s.test("removes only the given listener", (t, { feed, listener }) => {
      let removedListener = sinon.spy();
      feed.onEvent(listener);
      feed.onEvent(removedListener);

      feed.offEvent(removedListener);
      feed.emit("started");

      t.same(listener.args, [["started"]]);
      t.same(removedListener.args, []);
    });
  });

  s.describe("#clear", s => {
    s.test("removes all listeners", (t, { feed, listener }) => {
      feed.onEvent(listener);

      feed.clear();
      feed.emit("started");

      t.same(listener.args, []);
    });
  });
});

jutest("EventFeedMixin", s => {
  s.setup(() => {
    class Host {}
    EventFeedMixin.mixInto(Host);

    return { host: new Host(), listener: sinon.spy() };
  });

  s.test("lets others subscribe to events of the host", (t, { host, listener }) => {
    host.onEvent(listener);
    EventFeedMixin.of(host).emit("started");

    host.offEvent(listener);
    EventFeedMixin.of(host).emit("finished");

    t.same(listener.args, [["started"]]);
  });

  s.test("doesn't let others emit or clear events", (t, { host }) => {
    t.equal(host.emit, undefined);
    t.equal(host.clear, undefined);
  });
});
