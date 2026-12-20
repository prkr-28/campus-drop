import { test } from "node:test";
import assert from "node:assert/strict";
import {
  init,
  bill,
  apply,
  count,
  forecast,
  economics,
  modes,
} from "./model.mjs";
const join = (s, run = false) =>
  apply(s, { action: "join", items: [1, 0, 0, 0, 0, 0], mode: modes[+run] });
const step = (s, action, props = {}) => apply(s, { action, ...props });
test("Quote includes all fees", () => {
  let p = bill([1, 0, 0, 0, 0, 0], modes[0]);
  assert.equal(p.total, 152);
  assert.equal(p.standard, 202);
  assert.equal(join(init(), true).order.price.total, 167);
});
test("Reject invalid quantities and duplicates", () => {
  for (const v of [-1, 0, 2, 0.5])
    assert.throws(() =>
      step(init(), "join", { items: [v, 0, 0, 0, 0, 0], mode: modes[0] }),
    );
  assert.throws(() => join(join(init())));
});
test("Cancel below the selected minimum, explicit opt in only", () => {
  let s = join(init());
  step(s, "withdraw");
  step(s, "cutoff");
  assert.equal(s.stage, 7);
  assert.throws(() => step(s, "prep"));
  step(s, "standard");
  assert.equal(s.stage, 9);
});
test("Capacity is chosen by each kitchen", () => {
  let s = step(init(), "fill", { num: 55 });
  assert.equal(count(s), 24);
  assert.throws(() => join(s));
});
for (let run of [true, false])
  test(run ? "Runner paid once" : "Gate pickup", () => {
    let s = join(init(), run);
    assert.equal(count(s), 12);
    assert.throws(() => step(s, "dispatch"));
    for (const a of ["cutoff", "prep", "dispatch", "arrive", "handoff"])
      step(s, a);
    assert.equal(s.gate, 96);
    if (run) step(s, "accept");
    assert.throws(() => step(s, "verify", { code: "0000" }));
    step(s, "verify", { code: s.order.otp });
    assert.equal(s.payout, run ? 15 : 0);
    assert.throws(() => step(s, "verify", { code: s.order.otp }));
    assert.equal(s.stage, 6);
  });
test("Cost sensitivity and forecast", () => {
  let s = init();
  assert.equal(forecast(step(s, "vote", { vote: "Skip" })), 17);
  assert.equal(economics(s.cost, s.minimum).margin, 11);
  assert.equal(economics({ ...s.cost, trip: 240 }, 12).margin, 1);
  assert.equal(economics(s.cost, s.capacity).margin, 16);
});

test("Each restaurant has a separate minimum and maximum", () => {
  const s = init("rolls"),
    b = init("bowls");
  assert.equal(forecast(s), 12);
  step(s, "settings", { minimum: 6, capacity: 8 });
  join(s);
  assert.throws(() => step(s, "settings", { minimum: 7, capacity: 8 }));
  step(s, "cutoff");
  assert.equal(s.stage, 1);
  assert.throws(() => step(s, "settings", { minimum: 5, capacity: 10 }));
  assert.equal(b.capacity, 45);
  step(b, "fill", { num: 80 });
  assert.equal(count(b), 45);
  assert.throws(() => step(b, "guestJoin", { dish: 4 }));
});
test("No accidental overbooking or invalid settings", () => {
  const s = init();
  for (const [minimum, capacity] of [
    [0, 12],
    [15, 10],
    [5, 10],
    [1.5, 22],
    [5, 22.5],
    ["5", 22],
  ])
    assert.throws(() => step(s, "settings", { minimum, capacity }));
  step(s, "clearSamples");
  step(s, "settings", { minimum: 1, capacity: 1 });
  join(s);
  assert.throws(() => step(s, "guestJoin", { dish: 1 }));
  step(s, "leave");
  step(s, "guestJoin", { dish: 1 });
  assert.throws(() => join(s));
});
test("Guest and primary reservations respect the restaurant menu", () => {
  const s = init("bowls");
  assert.throws(() => join(s));
  assert.throws(() => step(s, "guestJoin", { dish: 0 }));
  step(s, "guestJoin", { dish: 4 });
  step(s, "settings", { minimum: 15, capacity: 36 });
  assert.equal(step(s, "reset").restaurant, "bowls");
});

import { normalise } from "./results.mjs";
test("Swiggy restaurant search accepts direct structured results", () => {
  const r = normalise(
    {
      structuredContent: {
        restaurants: [{ id: "1", name: "Cafe", areaName: "Campus" }],
      },
    },
    "search_restaurants",
  );
  assert.equal(r.live, true);
  assert.equal(r.items[0].shop, "Cafe");
});
test("Dish discovery handles both direct and nested results", () => {
  const data = {
    items: [{ name: "Roll", restaurant_name: "Cafe", restaurant_id: "55" }],
  };
  for (const result of [
    { structuredContent: data },
    { structuredContent: { success: true, data } },
    {
      content: [
        { type: "text", text: JSON.stringify({ success: true, data }) },
      ],
    },
  ]) {
    const r = normalise(result, "search_menu");
    assert.equal(r.items[0].dish, "Roll");
    assert.equal(r.items[0].shop, "Cafe");
  }
  assert.equal(
    normalise(
      {
        isError: true,
        structuredContent: { success: false, error: "addressId required" },
      },
      "get_restaurant_menu",
    ).live,
    false,
  );
  assert.equal(normalise({ content: [] }, "search_menu").live, false);
});
