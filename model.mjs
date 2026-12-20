import { z } from "zod";
export const menu = [
  [
    "Paneer Kathi Roll",
    130,
    true,
    "Mint chutney, pickled onions",
    "Bestseller",
  ],
  ["Chicken Dum Biryani", 149, false, "Basmati rice, fried onions, raita", ""],
  ["Steamed Veg Momos", 99, true, "Six pieces with chilli dip", "Mess escape"],
  ["Chicken Tikka Wrap", 139, false, "Grilled chicken, slaw, garlic mayo", ""],
  [
    "Rajma Rice Bowl",
    109,
    true,
    "Slow-cooked rajma, steamed rice",
    "Mess escape",
  ],
  ["Chilli Garlic Noodles", 119, true, "Wok-tossed noodles, bell peppers", ""],
].map(([name, price, veg, desc, tag], id) => ({
  id,
  name,
  price,
  veg,
  desc,
  tag,
}));
export const modes = ["Gate desk", "Hostel runner"];
export const stages = [
  "Pool open",
  "Pool locked",
  "Preparing",
  "On the way",
  "At the gate",
  "Ready for pickup",
  "Collected",
  "Cancelled",
  "Runner en route",
  "Standard demo",
];
// One independent pool per partner for the 9 PM service.
export const partners = [
  {
    id: "campus",
    name: "Campus Kitchen",
    minimum: 12,
    capacity: 24,
    dishes: [0, 1, 2, 3, 4, 5],
  },
  {
    id: "rolls",
    name: "Roll Junction",
    minimum: 6,
    capacity: 12,
    dishes: [0, 3, 2],
  },
  {
    id: "bowls",
    name: "Bowl House",
    minimum: 18,
    capacity: 45,
    dishes: [4, 1, 5],
  },
];
export const partner = (id) => partners.find((p) => p.id === id);
export const dishesFor = (s) =>
  partner(s.restaurant).dishes.map((i) => menu[i]);
export const init = (id = partners[0].id) => ({
  restaurant: id,
  minimum: partner(id).minimum,
  capacity: partner(id).capacity,
  version: 0,
  batch: partner(id).minimum - 1,
  guest: null,
  stage: 0,
  order: null,
  payout: 0,
  gate: null,
  exam: true,
  skip: 11,
  keep: 9,
  vote: null,
  dish: "Lauki dal & rice",
  cost: {
    trip: 120,
    handling: 5,
    rate: 20,
    variable: 5,
    baseline: 40,
    conversion: 6,
  },
});
const cart = z.array(z.number().int().min(0).max(5)).length(menu.length);
export function bill(items, mode) {
  cart.parse(items);
  z.enum(modes).parse(mode);
  const food = items.reduce((a, q, i) => a + q * menu[i].price, 0);
  const pack = 10,
    tax = Math.round(food * 0.05),
    platform = 5,
    runner = mode === modes[1] ? 15 : 0;
  const fixed = food + pack + tax + platform;
  return {
    food,
    pack,
    tax,
    platform,
    runner,
    total: fixed + runner,
    standard: fixed + 50,
    saving: 50 - runner,
  };
}
export function count(s) {
  return s.batch + Number(!!s.order) + Number(!!s.guest);
}
export function forecast(s) {
  const skipped =
    (s.skip + Number(s.vote === "Skip")) /
    (s.skip + s.keep + Number(!!s.vote) || 1);
  return Math.min(
    s.capacity,
    Math.round((400 * skipped * (s.exam ? 1.25 : 1) * s.cost.conversion) / 100),
  );
}
export function economics(cost, n) {
  const per = cost.trip / Math.max(n, 1) + cost.handling;
  return {
    per,
    margin: (130 * cost.rate) / 100 + 5 - cost.variable - per,
    cut: 100 * (1 - per / cost.baseline),
  };
}
function requireState(test, msg = "This action is no longer available.") {
  if (!test) throw Error(msg);
}
export function apply(s, b) {
  let n = count(s),
    a = s.stage;
  switch (b.action) {
    case "settings": {
      requireState(!a, "Pool settings lock at cutoff.");
      const value = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
      const { minimum, capacity } = z
        .object({ minimum: value, capacity: value })
        .parse(b);
      requireState(
        minimum <= capacity,
        "Minimum cannot exceed kitchen capacity.",
      );
      requireState(
        capacity >= n,
        "Capacity cannot be lower than the current reservations.",
      );
      requireState(
        !(s.order || s.guest) || minimum <= s.minimum,
        "You cannot raise the minimum after a student reserves.",
      );
      s.minimum = minimum;
      s.capacity = capacity;
      break;
    }
    case "clearSamples":
      requireState(!a);
      s.batch = 0;
      break;
    case "guestJoin": {
      requireState(!a && !s.guest && n < s.capacity);
      requireState(
        partner(s.restaurant).dishes.includes(b.dish),
        "Dish unavailable here.",
      );
      const items = menu.map((m) =>
        Number(m.id === z.number().int().min(0).max(5).parse(b.dish)),
      );
      const otp = String(Math.floor(Math.random() * 9000 + 1000));
      s.guest = { items, price: bill(items, modes[0]), otp, collected: false };
      break;
    }
    case "guestLeave":
      requireState(!a && s.guest);
      s.guest = null;
      break;
    case "guestVerify":
      requireState(s.gate && s.guest && !s.guest.collected);
      requireState(s.guest.otp === b.code, "Incorrect pickup code. Try again.");
      s.guest.collected = true;
      break;
    case "join": {
      requireState(
        !a && !s.order && n < s.capacity,
        "This pool is closed or you have already joined.",
      );
      let price = bill(b.items, b.mode);
      requireState(
        partner(s.restaurant).dishes.includes(b.items.indexOf(1)),
        "Choose a dish from this kitchen.",
      );
      requireState(
        price.food >= 99 && b.items.reduce((a, b) => a + b) === 1,
        "Select one dinner per student (minimum ₹99).",
      );
      s.order = {
        items: b.items,
        price,
        mode: b.mode,
        otp: String(Math.floor(Math.random() * 9000 + 1000)),
      };
      break;
    }
    case "leave":
      requireState(!a && s.order);
      s.order = null;
      break;
    case "withdraw":
      requireState(!a && s.batch > 0);
      s.batch--;
      break;
    case "fill":
      requireState(!a && n < s.capacity);
      s.batch += Math.min(
        s.capacity - n,
        z.number().int().positive().parse(b.num),
      );
      break;
    case "cutoff":
      requireState(!a);
      s.stage = n >= s.minimum ? 1 : 7;
      s.predicted = forecast(s);
      break;
    case "prep":
      requireState(a === 1);
      s.stage = 2;
      break;
    case "dispatch":
      requireState(a === 2);
      s.stage = 3;
      break;
    case "arrive":
      requireState(a === 3);
      s.stage = 4;
      break;
    case "handoff":
      requireState(a === 4);
      s.gate = 60 + n * 3;
      s.stage = s.order ? 5 : 6;
      break;
    case "accept":
      requireState(a === 5 && s.order?.mode === modes[1]);
      s.stage = 8;
      break;
    case "verify":
      requireState((a === 5 && s.order?.mode === modes[0]) || a === 8);
      requireState(s.order.otp === b.code, "Incorrect pickup code. Try again.");
      if (a === 8) s.payout = 15;
      s.stage = 6;
      break;
    case "standard":
      requireState(a === 7 && s.order);
      s.stage = 9;
      break;
    case "vote":
      requireState(!a);
      s.vote = z.enum(["Skip", "Eat"]).parse(b.vote);
      break;
    case "meal":
      requireState(!a);
      {
        let dish = z.string().trim().min(2).max(55).parse(b.dish);
        if (dish !== s.dish) {
          s.skip = 0;
          s.keep = 0;
          s.vote = null;
        }
        s.dish = dish;
        s.exam = z.boolean().parse(b.exam);
      }
      break;
    case "cost": {
      let x = z.number().min(0).max(100);
      s.cost = z
        .object({
          trip: z.number().min(1).max(2000),
          handling: x,
          rate: x,
          variable: x,
          baseline: x.min(1),
          conversion: x,
        })
        .parse(b.cost);
      break;
    }
    case "reset":
      return { ...init(s.restaurant), version: s.version + 1 };
    default:
      throw Error("Unknown action.");
  }
  s.version++;
  return s;
}
