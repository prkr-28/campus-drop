import React, { useState as use, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  MapPin,
  ShoppingBag,
  Users,
  Clock3,
  ChevronDown,
  ArrowRight,
  Plus,
  Minus,
  X,
  Search,
  Check,
  Share2,
  PackageCheck,
  Utensils,
  ChefHat,
  Bike,
  ChartNoAxesCombined,
  SlidersHorizontal,
  RotateCcw,
  House,
  GraduationCap,
  Store,
  Radio,
  ArrowLeft,
  ClipboardList,
  ArrowUpRight,
  TicketPercent,
  Flame,
  ShoppingBasket,
  Leaf,
  ChevronRight,
  Navigation,
  ScanLine,
  Wifi,
  Gift,
} from "lucide-react";
import {
  menu,
  modes,
  bill,
  count,
  forecast,
  partners,
  partner,
  dishesFor,
  economics,
  stages,
} from "./model.mjs";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
const params = new URLSearchParams(location.search);
const current = partner(params.get("restaurant")) || partners[0];
const inviteUrl = "/?drop=dinner&restaurant=" + current.id;
const money = (n) => "₹" + Number(n.toFixed(2)),
  api = async (path, b) => {
    let r = await fetch(
      "/api/" +
        path +
        (path.includes("?") ? "&" : "?") +
        "restaurant=" +
        current.id,
      b
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(b),
          }
        : {},
    );
    let j = await r.json();
    if (!r.ok) throw Object.assign(Error(j.error), { status: r.status });
    return j;
  };
const icons = {
  Menu: Utensils,
  "Mess Sync": Flame,
  "My drop": ShoppingBag,
  Kitchen: ChefHat,
  Rider: Bike,
  Runner: Navigation,
  Ops: ChartNoAxesCombined,
  "Food MCP": Radio,
  "Campus test": ClipboardList,
};
function Pic({ i }) {
  return (
    <div
      className="pic"
      role="img"
      aria-label={menu[i].name}
      style={{
        backgroundPosition: (i % 3) * 50 + "% " + (i > 2 ? 100 : 0) + "%",
      }}
    />
  );
}
function Row({ a, b, cls = "" }) {
  return (
    <div className={"row " + cls}>
      <span>{a}</span>
      <strong>{b}</strong>
    </div>
  );
}
function Tag({ children }) {
  return <small className="tag">{children}</small>;
}
function App() {
  const [s, set] = use(null),
    [tab, T] = use(
      location.search.includes("mcp")
        ? "Food MCP"
        : params.get("role") === "Kitchen"
          ? "Kitchen"
          : "Menu",
    ),
    [modal, M] = use(""),
    [err, E] = use(""),
    [cart, C] = use(-1),
    [mode, H] = use(modes[0]),
    [base, B] = use(false),
    [filter, F] = use("All"),
    [q, Q] = use(""),
    [pass, P] = use(""),
    [busy, W] = use(false),
    [copied, Y] = use(false);
  async function load() {
    try {
      const r = await api("state");
      set((old) => (old && old.version > r.version ? old : r));
    } catch {
      E("Cannot reach the demo. Reconnecting…");
    }
  }
  useEffect(() => {
    load();
    let i = setInterval(load, 3500);
    return () => clearInterval(i);
  }, []);
  useEffect(() => {
    let fn = (e) => {
      if (e.key === "Escape") M("");
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  useEffect(() => {
    if (err) {
      let t = setTimeout(() => E(""), 3800);
      return () => clearTimeout(t);
    }
  }, [err]);
  if (!s) return <main>{err || "Loading Campus Drop…"}</main>;
  const n = count(s),
    a = s.stage,
    o = s.order,
    runner = o?.mode === modes[1],
    locked = n >= s.minimum,
    full = n >= s.capacity,
    idx = o ? o.items.indexOf(1) : cart,
    items = menu.map((m) => Number(m.id === cart)),
    p = cart >= 0 ? bill(items, mode) : null;
  function go(t) {
    T(t);
    M("");
    P("");
    window.scrollTo(0, 0);
  }
  async function act(action, data = {}, cb) {
    if (busy) return;
    W(true);
    try {
      let out;
      try {
        out = await api("action", { action, version: s.version, ...data });
      } catch (conflict) {
        // The other student's handoff can advance the shared version between polls.
        if (
          conflict.status !== 409 ||
          !["verify", "guestVerify"].includes(action)
        )
          throw conflict;
        const latest = await api("state");
        const seat = action === "verify" ? "order" : "guest";
        if (!latest.gate || latest[seat]?.otp !== s[seat]?.otp) throw conflict;
        out = await api("action", { action, version: latest.version, ...data });
      }
      set(out);
      E("");
      cb?.(out);
    } catch (e) {
      E(e.message);
      load();
    } finally {
      W(false);
    }
  }
  function reset() {
    act("reset", {}, () => {
      C(-1);
      H(modes[0]);
      Q("");
      F("All");
      go("Menu");
    });
  }
  const advance = () =>
    act("cutoff", {}, (r) => go(r.stage === 7 ? "My drop" : "Kitchen"));
  const share =
    "Join " +
    current.name +
    " for the 9 PM dinner drop at IIIT Bhubaneswar. " +
    (locked ? "Delivery is free!" : s.minimum - n + " more for ₹0 delivery!") +
    " Order by 8:30 PM. " +
    location.origin +
    inviteUrl;
  const nav = (t) => {
    const I = icons[t];
    return (
      <button
        key={t}
        className={"nav " + (tab === t ? "active" : "")}
        onClick={() => go(t)}
      >
        <I />
        {t}
      </button>
    );
  };
  const pool = (
    <section className="panel pool">
      <div className="row">
        <h2>Campus pool</h2>
        <Tag>
          <i />
          {a ? stages[a] : full ? "Full" : "Open"}
        </Tag>
      </div>
      <div className="people">
        <div className="faces">
          {["A", "R", "K"].map((v) => (
            <span key={v}>{v}</span>
          ))}
        </div>
        <b>{n} students joined</b>
      </div>
      <div className="meter" aria-label={n + " orders of " + s.capacity}>
        <i
          className="threshold"
          style={{ left: (100 * s.minimum) / s.capacity + "%" }}
        />
        <span style={{ width: Math.min((n / s.capacity) * 100, 100) + "%" }} />
        <div>
          <Store size={16} />
        </div>
      </div>
      <h3>
        {a === 7 || a === 9
          ? "Minimum missed"
          : locked
            ? "₹0 delivery unlocked!"
            : s.minimum - n + " more for free delivery"}
      </h3>
      <p>
        {current.name} · {n} / {s.capacity} orders
        <br />
        {a === 7 || a === 9
          ? "No charge for this drop."
          : a
            ? "Minimum of " + s.minimum + " met."
            : full
              ? "All spots taken."
              : locked
                ? s.capacity - n + " spots left until 8:30 PM."
                : "Reach " + s.minimum + " by 8:30 PM or pay nothing."}
      </p>
      {!a && !full && (
        <button
          className="outline wide"
          onClick={() => {
            M("Invite hostel mates");
            Y(false);
          }}
        >
          <Share2 /> Invite hostel mates
        </button>
      )}
    </section>
  );
  const side = (
    <aside>
      {pool}
      <section className="panel where">
        <h3>Drop details</h3>
        <div className="line">
          <Store />
          <div>
            <b>{current.name}</b>
            <p>One dinner per student</p>
          </div>
        </div>
        <div className="line">
          <MapPin />
          <div>
            <b>Main Gate, 9:00 PM</b>
            <p>Pickup desk or Block A runner</p>
          </div>
        </div>
      </section>
      <button className="mess" onClick={() => go("Mess Sync")}>
        <Flame />
        <span>
          Skipping the mess?<em>Vote on tonight’s menu</em>
        </span>
        <ChevronRight />
      </button>
    </aside>
  );
  const list = dishesFor(s).filter(
    (m) =>
      (!q || (m.name + " " + m.desc).toLowerCase().includes(q.toLowerCase())) &&
      (filter === "All" ||
        (filter === "Veg" && m.veg) ||
        (filter === "Under ₹120" && m.price < 120) ||
        (filter === "Non-veg" && !m.veg)),
  );
  if (location.search.includes("drop=dinner"))
    return <Guest {...{ s, n, act, busy, err }} />;
  const home = (
    <div className="grid">
      <div>
        <section className="hero">
          <div className="kicker">
            <Clock3 /> TONIGHT AT 9 PM
          </div>
          <h1>Dinner Drop</h1>
          <div className="lead">₹0 delivery at {s.minimum} orders</div>
          <div className="by">
            {a ? stages[a] : "Join by 8:30 PM"} <span>•</span> ₹99 minimum
          </div>
        </section>
        <div className="row menuhead">
          <h2>Tonight’s menu</h2>
          <label className="search">
            <Search />
            <input
              placeholder="Search dishes"
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
          </label>
        </div>
        <div className="filters">
          {["All", "Veg", "Non-veg", "Under ₹120"].map((x) => (
            <button
              key={x}
              className={x === filter ? "sel" : ""}
              onClick={() => F(x)}
            >
              {x.includes("eg") && (
                <i className={x === "Veg" ? "green" : "red"} />
              )}
              {x}
            </button>
          ))}
        </div>
        <div className="cards">
          {list.map((m) => (
            <article key={m.id}>
              <div className="frame">
                <Pic i={m.id} />
                {m.tag && <span className="ribbon">{m.tag}</span>}
              </div>
              <div className="food">
                <b>
                  <i className={m.veg ? "green" : "red"} />
                  {m.name}
                </b>
                <p>{m.desc}</p>
                <div className="row">
                  <strong>{money(m.price)}</strong>
                  <button
                    aria-label={"Add " + m.name}
                    className="add"
                    disabled={!!a || !!o || full}
                    onClick={() => {
                      C(m.id);
                      B(false);
                      M("Review dinner");
                    }}
                  >
                    {o ? (
                      "Joined"
                    ) : a || full ? (
                      "Closed"
                    ) : (
                      <>
                        ADD <Plus size={13} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        {!list.length && (
          <p>
            No dishes match.{" "}
            <button
              onClick={() => {
                Q("");
                F("All");
              }}
            >
              Show all
            </button>
          </p>
        )}
      </div>
      {side}
    </div>
  );
  const verify = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        act("verify", { code: pass }, () => P(""));
      }}
    >
      <label>
        Student pickup code
        <input
          className="code"
          value={pass}
          inputMode="numeric"
          placeholder="4 digits"
          maxLength={4}
          onChange={(e) => P(e.target.value)}
        />
      </label>
      <button className="primary wide" disabled={pass.length !== 4}>
        Confirm handoff <Check />
      </button>
    </form>
  );
  const track = (
    <div className="grid">
      <section className="panel big">
        <Tag>9 PM DINNER</Tag>
        <h1>
          {!o
            ? "No dinner reserved"
            : a === 7
              ? "Drop cancelled"
              : a === 9
                ? "Standard delivery selected"
                : a === 6
                  ? "Dinner collected!"
                  : a === 5 && runner
                    ? "Waiting for runner"
                    : stages[a]}
        </h1>
        {!o ? (
          <button className="primary" onClick={() => go("Menu")}>
            Browse menu
          </button>
        ) : (
          <>
            <div className="chosen">
              <div>
                <Pic i={idx} />
              </div>
              <div>
                <b>{menu[idx].name}</b>
                <p>
                  {a === 9 ? "Standard delivery" : o.mode} ·{" "}
                  {a === 7
                    ? "No charge"
                    : money(a === 9 ? o.price.standard : o.price.total)}
                </p>
              </div>
            </div>
            {a === 7 ? (
              <>
                <p>
                  Only {n} joined. You won’t be charged. You can choose a
                  separate delivery instead.
                </p>
                <button className="primary" onClick={() => act("standard")}>
                  Switch to standard · {money(o.price.standard)}
                </button>
              </>
            ) : a === 9 ? (
              <p>Simulated conversion only. No payment or order was sent.</p>
            ) : (
              <>
                {a === 6 ? (
                  <div className="success">
                    You saved {money(o.price.saving)} on dinner.{" "}
                    {runner ? "Runner earned ₹15." : ""}
                  </div>
                ) : a >= 5 ? (
                  <div className="success">
                    Pickup code <strong className="digits">{o.otp}</strong>{" "}
                    {runner
                      ? "Share at Block A when your runner arrives."
                      : "Show at the Main Gate desk."}
                  </div>
                ) : (
                  <p>
                    {!a
                      ? "You can leave until the 8:30 PM cutoff."
                      : runner
                        ? "Your runner will meet you at Block A."
                        : "Collect at the Main Gate desk."}
                  </p>
                )}
                <div className="steps">
                  {[
                    "Reserved",
                    "Pool locked",
                    "Kitchen prep",
                    "In transit",
                    "At gate",
                    runner ? "Runner pickup" : "Gate desk",
                    "Collected",
                  ].map((x, i) => (
                    <div
                      key={x}
                      className={i <= (a === 8 ? 5 : a) ? "done" : ""}
                    >
                      <span>{i <= (a === 8 ? 5 : a) ? <Check /> : i + 1}</span>
                      {x}
                    </div>
                  ))}
                </div>
                {a === 5 && !runner && verify}
                {!a && (
                  <button
                    className="outline"
                    onClick={() => act("leave", {}, () => go("Menu"))}
                  >
                    Leave this pool
                  </button>
                )}
              </>
            )}
          </>
        )}
      </section>
      {pool}
    </div>
  );
  const job =
    tab === "Kitchen" ? (
      <>
        <Tag>{current.name}</Tag>
        <h1>
          {!a
            ? "Dinner forecast"
            : a === 7 || a === 9
              ? "Batch cancelled"
              : n + " confirmed dinners"}
        </h1>
        {!a ? (
          <Limits key={s.minimum + "-" + s.capacity} {...{ s, act, busy, n }} />
        ) : (
          <p>
            Final limits · {s.minimum} minimum · {s.capacity} capacity
          </p>
        )}
        <div className="success">
          Forecast from Mess Sync · {s.predicted ?? forecast(s)} dinners
        </div>
        {a !== 7 &&
          a !== 9 &&
          dishesFor(s).map((m) => (
            <Row
              key={m.id}
              a={m.name}
              b={
                Math.floor(s.batch / current.dishes.length) +
                Number(
                  current.dishes.indexOf(m.id) <
                    s.batch % current.dishes.length,
                ) +
                (o?.items[m.id] || 0) +
                (s.guest?.items[m.id] || 0)
              }
            />
          ))}
        <p>
          {!a
            ? "Reserve capacity now. Cook only after cutoff."
            : a === 1
              ? "Prepare the confirmed list and label each bag."
              : stages[a]}
        </p>
        {!a ? (
          <button className="primary" onClick={advance}>
            Simulate cutoff
          </button>
        ) : a === 1 ? (
          <button className="primary" onClick={() => act("prep")}>
            Start batch prep
          </button>
        ) : a === 2 ? (
          <button
            className="primary"
            onClick={() => act("dispatch", {}, () => go("Rider"))}
          >
            Dispatch crate <Bike />
          </button>
        ) : null}
      </>
    ) : tab === "Rider" ? (
      <>
        <Tag>Delivery partner</Tag>
        <h1>{s.gate ? "Crate handed over" : stages[a]}</h1>
        <Row a="Route" b={current.name + " to Main Gate"} />
        <Row a="Meals in this batch" b={a === 7 || a === 9 ? 0 : n} />
        <Row a="Handoff" b="Staffed gate desk" />
        <p>
          Transfer sealed bags together. The desk verifies each pickup code.
        </p>
        {a === 3 ? (
          <button className="primary" onClick={() => act("arrive")}>
            Arrived at gate
          </button>
        ) : a === 4 ? (
          <button className="primary" onClick={() => act("handoff")}>
            Hand over crate
          </button>
        ) : s.gate ? (
          <>
            <div className="success">
              Modelled gate time · {s.gate} seconds
              <br />
              60 seconds plus 3 seconds per bag
            </div>
            <button
              className="primary"
              onClick={() => go(runner ? "Runner" : "My drop")}
            >
              {runner ? "View runner job" : "Collect dinner"}
            </button>
          </>
        ) : (
          <p>Waiting for kitchen dispatch.</p>
        )}
      </>
    ) : (
      <>
        <Tag>Verified runner · Simulation</Tag>
        <h1>{s.payout ? "₹15 earned" : "Block A delivery"}</h1>
        <p>
          Transfer one sealed dinner from the gate desk to the hostel lobby.
          Verify the student’s code to earn ₹15.
        </p>
        {s.payout ? (
          <div className="success">
            Handoff confirmed · ₹15 credited to demo wallet
          </div>
        ) : runner && a === 5 ? (
          <button className="primary" onClick={() => act("accept")}>
            Accept and pick up
          </button>
        ) : a === 8 ? (
          <>
            <button className="outline" onClick={() => go("My drop")}>
              View student code
            </button>
            {verify}
          </>
        ) : (
          <p>No active runner job. Choose a hostel runner at checkout.</p>
        )}
      </>
    );
  const controls = (
    <>
      <Row a="Dinner batch" b={n + " / " + s.capacity} />
      <Row a="Status" b={!a && full ? "Full" : stages[a]} />
      {!a && (
        <>
          <p>Add simulated classmates to test the cutoff.</p>
          <div className="duo">
            <button
              className="outline"
              disabled={full}
              onClick={() => act("fill", { num: 1 })}
            >
              +1 student
            </button>
            <button
              className="outline"
              disabled={full}
              onClick={() => act("fill", { num: 5 })}
            >
              +5 students
            </button>
          </div>
          <button
            className="outline wide"
            disabled={!s.batch}
            onClick={() => act("withdraw")}
          >
            Remove one simulated student
          </button>
          <button className="primary wide" onClick={advance}>
            Close pool at 8:30 PM
          </button>
        </>
      )}
      <div className="switches">{Object.keys(icons).slice(3).map(nav)}</div>
      <button className="outline wide" onClick={reset}>
        <RotateCcw /> Reset dinner demo
      </button>
      <p>
        {s.db} · No real orders or payments. Demo controls advance time. Reset
        restores only this restaurant and preserves campus test responses.
      </p>
    </>
  );
  return (
    <>
      <header>
        <div className="wrap">
          <button className="brand" onClick={() => go("Menu")}>
            <span>
              <ShoppingBasket />
            </span>
            Campus Drop
          </button>
          <div className="place">
            <MapPin />
            IIIT Bhubaneswar
          </div>
          <nav>{Object.keys(icons).slice(0, 3).map(nav)}</nav>
          <button className="demo" onClick={() => M("Demo controls")}>
            <SlidersHorizontal />
            Demo <ChevronDown />
          </button>
        </div>
      </header>
      <main>
        <div className="partnerLine">
          <span className="partnerLabel">
            <Store /> Restaurant
          </span>
          <div className="partnerTabs">
            {partners.map((k) => (
              <button
                aria-pressed={current.id === k.id}
                key={k.id}
                disabled={busy}
                onClick={() => {
                  if (k.id !== current.id)
                    location.assign(
                      "/?restaurant=" +
                        k.id +
                        (tab === "Kitchen" ? "&role=Kitchen" : ""),
                    );
                }}
              >
                {k.name}
              </button>
            ))}
          </div>
          <button className="manage" onClick={() => go("Food MCP")}>
            <Radio />
            Food MCP
          </button>
          <button
            className="manage limitsLink"
            onClick={() => go(tab === "Kitchen" ? "Menu" : "Kitchen")}
          >
            <ChefHat />
            {tab === "Kitchen" ? "Student menu" : "Manage pool"}
          </button>
        </div>
        {tab !== "Menu" && (
          <div className="row back">
            <button onClick={() => go("Menu")}>
              <ArrowLeft /> Dinner Drop
            </button>
            <small>{tab} / Simulation</small>
          </div>
        )}
        {tab === "Menu" ? (
          home
        ) : tab === "My drop" ? (
          track
        ) : tab === "Mess Sync" ? (
          <Mess {...{ s, act, go }} />
        ) : tab === "Ops" ? (
          <Ops {...{ s, act, n }} />
        ) : tab === "Food MCP" ? (
          <Discovery {...{ s, go, load }} />
        ) : tab === "Campus test" ? (
          <Study db={s.db} s={s} />
        ) : (
          <div className="grid">
            <section className="panel big">{job}</section>
            <section className="panel">
              <h2>Demo controls</h2>
              {controls}
            </section>
          </div>
        )}
        <footer>
          <span>Team coders · IIIT Bhubaneswar</span>
          <button onClick={() => go("Food MCP")}>
            Food MCP <ArrowUpRight />
          </button>
          <button onClick={() => go("Campus test")}>Campus test</button>
          <span>Simulated menu & delivery · {s.db}</span>
        </footer>
      </main>
      {tab === "Menu" && (o || (cart >= 0 && !a)) && (
        <button
          className="floating"
          onClick={() => (o ? go("My drop") : M("Review dinner"))}
        >
          <ShoppingBag />
          {o
            ? "My drop · " + stages[a]
            : "Review dinner · " + money(p.total)}{" "}
          <ArrowRight />
        </button>
      )}
      {modal && (
        <div
          className="shade"
          onClick={(e) => {
            if (e.target === e.currentTarget) M("");
          }}
        >
          <div
            className="dialog"
            role="dialog"
            aria-label={modal}
            aria-modal="true"
          >
            <div className="row">
              <h2>{modal}</h2>
              <button aria-label="Close" onClick={() => M("")}>
                <X />
              </button>
            </div>
            {modal === "Demo controls" ? (
              controls
            ) : modal === "Invite hostel mates" ? (
              <>
                <p>{share}</p>
                <button
                  className="primary wide"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(share);
                      Y(true);
                    } catch {
                      E("Please select and copy the message.");
                    }
                  }}
                >
                  {copied ? "Copied" : "Copy invitation"}
                </button>
                <a
                  className="outline wide"
                  target="_blank"
                  rel="noopener"
                  href={inviteUrl}
                >
                  Open second student view <ArrowUpRight />
                </a>
                <p>
                  Open this link in the same browser to share your demo pool.
                </p>
              </>
            ) : (
              p && (
                <>
                  <div className="chosen">
                    <div>
                      <Pic i={cart} />
                    </div>
                    <div>
                      <b>{menu[cart].name}</b>
                      <p>{current.name} · 9:00 PM</p>
                    </div>
                    <button
                      aria-label="Remove"
                      onClick={() => {
                        C(-1);
                        M("");
                      }}
                    >
                      <X />
                    </button>
                  </div>
                  <h3>Where will you collect?</h3>
                  <div className="duo">
                    {modes.map((v, i) => (
                      <button
                        key={v}
                        className={mode === v ? "pick" : ""}
                        onClick={() => {
                          H(v);
                          B(false);
                        }}
                      >
                        {v}
                        <em>{i ? "Block A · +₹15" : "Main Gate · Free"}</em>
                      </button>
                    ))}
                  </div>
                  <div className="compare">
                    <button
                      className={base ? "on" : ""}
                      onClick={() => B(true)}
                    >
                      Standard
                    </button>
                    <button
                      className={!base ? "on" : ""}
                      onClick={() => B(false)}
                    >
                      Campus Drop
                    </button>
                  </div>
                  <div className="receipt" key={String(base) + mode}>
                    <Row a="Food" b={money(p.food)} />
                    <Row a="Packaging + platform fee" b="₹10 + ₹5" />
                    <Row a="Estimated tax" b={money(p.tax)} />
                    <Row
                      a={
                        base
                          ? "Delivery"
                          : "Delivery at " + s.minimum + " orders"
                      }
                      b={base ? "₹50" : "₹0"}
                    />
                    {!base && p.runner > 0 && <Row a="Runner fee" b="₹15" />}
                    <Row
                      cls="total"
                      a="Total"
                      b={money(base ? p.standard : p.total)}
                    />
                  </div>
                  <div className="success">
                    Save {money(p.saving)} compared with standard delivery
                  </div>
                  <button
                    className="primary wide"
                    disabled={!!a || !!o || full}
                    onClick={() =>
                      base
                        ? B(false)
                        : act("join", { items, mode }, () => {
                            C(-1);
                            go("My drop");
                          })
                    }
                  >
                    {base
                      ? "View Campus Drop"
                      : "Join drop · " + money(p.total)}{" "}
                    <ArrowRight />
                  </button>
                  <small>
                    Illustrative bill. No charge below {s.minimum} orders.
                  </small>
                </>
              )
            )}
          </div>
        </div>
      )}
      {err && <div role="alert">{err}</div>}
    </>
  );
}

function Mess({ s, act, go }) {
  const [d, D] = use(s.dish),
    [ex, X] = use(s.exam),
    [msg, S] = use("");
  return (
    <div className="grid">
      <section className="panel big">
        <Tag>Hostel A · Tuesday</Tag>
        <h1>Mess Sync</h1>
        <p>
          What’s for dinner? Help the kitchen estimate demand two hours before
          the drop.
        </p>
        <label>
          Tonight’s mess menu
          <input
            disabled={!!s.stage}
            value={d}
            onChange={(e) => D(e.target.value)}
            maxLength={55}
          />
        </label>
        <label className="tick">
          <input
            type="checkbox"
            disabled={!!s.stage}
            checked={ex}
            onChange={(e) => X(e.target.checked)}
          />
          Exam tomorrow
        </label>
        <button
          className="outline"
          disabled={!!s.stage || d.trim().length < 2}
          onClick={() =>
            act("meal", { dish: d, exam: ex }, () => S("Menu saved"))
          }
        >
          Save menu
        </button>{" "}
        {msg}
        <h3>Will you eat {s.dish}?</h3>
        <div className="duo">
          {["Eat", "Skip"].map((v) => (
            <button
              key={v}
              disabled={!!s.stage}
              className={s.vote === v ? "pick" : ""}
              onClick={() => act("vote", { vote: v })}
            >
              {v === "Eat" ? "Eat at the mess" : "Skip dinner here"}
            </button>
          ))}
        </div>
        <p>
          {s.skip + Number(s.vote === "Skip")} skip votes out of{" "}
          {s.skip + s.keep + Number(!!s.vote)} demo votes. Changing the dish
          clears this sample.
        </p>
      </section>
      <section className="panel">
        <h2>Kitchen forecast</h2>
        <div className="stat">{s.predicted ?? forecast(s)} meals</div>
        <p>
          400 residents × skip share × {s.exam ? "1.25" : "1"} exam factor ×{" "}
          {s.cost.conversion}% conversion. {current.name} can prepare{" "}
          {s.capacity} dinners.
        </p>
        <div className="success">
          Hold capacity. Only cook confirmed orders.
        </div>
        <button className="primary wide" onClick={() => go("Kitchen")}>
          View kitchen <ArrowRight />
        </button>
        <p>Rule-based simulation using sample votes.</p>
      </section>
    </div>
  );
}
function Ops({ s, act, n }) {
  const [cost, U] = use(s.cost),
    [msg, S] = use(""),
    c = economics(cost, n);
  return (
    <div className="grid">
      <section className="panel big">
        <Tag>Illustrative economics</Tag>
        <h1>Cost per dinner</h1>
        <p>
          ₹130 meal · {n || "1 hypothetical"} reservations · {stages[s.stage]}
        </p>
        {[
          ["Standard", cost.baseline],
          ["Campus Drop", c.per],
        ].map(([name, x]) => (
          <div key={name}>
            <Row a={name} b={money(x)} />
            <div className="bar">
              <div
                style={{
                  width: (x / Math.max(c.per, cost.baseline)) * 100 + "%",
                  background: name === "Standard" ? "#c7c9ce" : "#ff5200",
                }}
              />
            </div>
          </div>
        ))}
        <div className="stat">{money(c.margin)}</div>
        <b>Modelled contribution per order</b>
        <p>
          ₹130 × {cost.rate}% commission + ₹5 platform fee −{" "}
          {money(cost.variable)} variable costs − {money(c.per)} fulfilment.
          Runner fees pass through to runners. Excludes pilot setup and fixed
          costs.
        </p>
        <Row a="Dinner forecast" b={(s.predicted ?? forecast(s)) + " meals"} />
        <Row
          a="Gate handoff model"
          b={s.gate ? s.gate + " seconds" : "Pending"}
        />
        <Row a="Runner payout" b={money(s.payout)} />
        <div className="success">
          At the minimum of {s.minimum}, contribution is{" "}
          {money(economics(cost, s.minimum).margin)} per meal. At capacity (
          {s.capacity}), it is {money(economics(cost, s.capacity).margin)}.
          Assumes one trip. Verify vehicle capacity before dispatch.
        </div>
      </section>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          act("cost", { cost }, () => S("Assumptions saved"));
        }}
      >
        <h2>Assumptions</h2>
        <p>Fulfilment = trip cost ÷ orders + desk handling</p>
        {Object.entries({
          trip: "Batch trip (₹)",
          handling: "Desk per meal (₹)",
          rate: "Commission (%)",
          variable: "Other costs (₹)",
          baseline: "Solo trip (₹)",
          conversion: "Conversion (%)",
        }).map(([k, v]) => (
          <label className="field" key={k}>
            {v}
            <input
              type="number"
              required
              min={["trip", "baseline"].includes(k) ? 1 : 0}
              max={k === "trip" ? 2000 : 100}
              value={cost[k]}
              onChange={(e) => {
                U({ ...cost, [k]: Number(e.target.value) });
                S("");
              }}
            />
          </label>
        ))}
        <button className="primary wide">Save assumptions</button>
        <small>{msg}</small>
      </form>
    </div>
  );
}
function Discovery({ s, go, load }) {
  const [mode, setMode] = use("restaurants"),
    [q, Q] = use("biryani"),
    [res, R] = use(null),
    [busy, W] = use(false),
    [selected, select] = use(null),
    [plans, list] = use([]),
    [msg, report] = use(""),
    [min, A] = use(12),
    [cap, B] = use(24);
  const fetchPlans = () =>
    api("plans")
      .then(list)
      .catch(() => report("Could not load saved proposals."));
  useEffect(() => {
    fetchPlans();
  }, []);
  function change(next) {
    setMode(next);
    Q(next === "restaurants" ? "biryani" : "paneer roll");
    R(null);
    select(null);
    report("");
  }
  async function search(e) {
    e.preventDefault();
    if (!q.trim()) return;
    W(true);
    report("");
    R(null);
    select(null);
    try {
      let r = await api("search?mode=" + mode + "&q=" + encodeURIComponent(q));
      if (!r.live) {
        const items =
          mode === "restaurants"
            ? partners.map((k) => ({
                shop: k.name,
                id: k.id,
                detail: "Demo kitchen",
              }))
            : menu
                .filter((m) =>
                  q
                    .toLowerCase()
                    .split(" ")
                    .some((x) => m.name.toLowerCase().includes(x)),
                )
                .map((m) => ({ dish: m.name, shop: "Campus Kitchen" }));
        r = { ...r, items };
      }
      R({ ...r, query: q });
    } catch {
      report("Could not reach Food MCP. Please retry.");
    } finally {
      W(false);
    }
  }
  const propose = (x) => {
    select(x);
    A(s.minimum);
    B(s.capacity);
    report("");
  };
  const valid =
    Number.isSafeInteger(+min) &&
    Number.isSafeInteger(+cap) &&
    min > 0 &&
    +cap >= +min;
  async function save(e) {
    e.preventDefault();
    W(true);
    try {
      await api("plans", {
        shop: selected.shop,
        dish: selected.dish || "Menu to confirm",
        minimum: +min,
        capacity: +cap,
        source: res.live ? "Swiggy Food" : "sample",
      });
      await fetchPlans();
      report("Saved to the pilot shortlist. No restaurant was contacted.");
      select(null);
    } catch (e) {
      report(e.message);
    } finally {
      W(false);
    }
  }
  return (
    <div className="grid discover">
      <section className="panel big">
        <Tag>Swiggy Food MCP · Read only</Tag>
        <h1>Find a campus partner</h1>
        <p>
          Search near IIIT Bhubaneswar, then shortlist a kitchen for the 9 PM
          drop.
        </p>
        <div className="filters">
          {["restaurants", "dishes"].map((v, i) => (
            <button
              key={v}
              disabled={busy}
              className={mode === v ? "sel" : ""}
              onClick={() => change(v)}
            >
              {i ? "Dishes" : "Restaurants"}
            </button>
          ))}
        </div>
        <form className="line" onSubmit={search}>
          <input
            placeholder="Search near campus"
            disabled={busy}
            aria-label="Food search"
            required
            maxLength={60}
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <button className="primary" disabled={busy}>
            <Search />
            {busy ? "Searching…" : "Search"}
          </button>
        </form>
        {res && (
          <>
            <div className={res.live ? "success" : "sampleFlag"}>
              {res.live
                ? "Live Swiggy results"
                : res.reason + " Sample matches only"}{" "}
              · {res.tool} · {res.ms} ms
            </div>
            {res.items.map((m, i) => (
              <div key={i} className="row resultRow">
                <div>
                  <b>{m.dish || m.shop}</b>
                  <em>{m.dish ? m.shop : m.detail}</em>
                </div>
                <button
                  className="outline"
                  onClick={() => propose(m)}
                  disabled={!m.shop}
                >
                  Plan pool <ArrowRight />
                </button>
              </div>
            ))}
            {!res.items.length && <p>No matches. Try another query.</p>}
          </>
        )}
      </section>
      <aside>
        {selected ? (
          <form className="panel" onSubmit={save}>
            <Tag>Proposed 9 PM pool</Tag>
            <h2>{selected.shop}</h2>
            <p>{selected.dish || "Choose a menu with the kitchen."}</p>
            <label>
              Minimum orders
              <input
                required
                type="number"
                min="1"
                value={min}
                onChange={(e) => A(e.target.value)}
              />
            </label>
            <label>
              Kitchen capacity
              <input
                required
                type="number"
                min="1"
                value={cap}
                onChange={(e) => B(e.target.value)}
              />
            </label>
            <small>
              {valid
                ? "Confirm these limits with the restaurant before opening a pool."
                : "Enter a valid minimum and capacity."}
            </small>
            <button className="primary wide" disabled={busy || !valid}>
              Save proposal
            </button>
          </form>
        ) : null}
        <section className="panel">
          <h2>Pilot shortlist</h2>
          {msg && <p role="status">{msg}</p>}
          {!plans.length && (
            <p>Pick a result to propose an order minimum and capacity.</p>
          )}
          {plans.map((m) => (
            <div className="proposal" key={m.shop}>
              <b>{m.shop}</b>
              <p>{m.dish}</p>
              <strong>
                {m.minimum} minimum · {m.capacity} capacity
              </strong>
              <em>{m.source} · Proposed only</em>
            </div>
          ))}
        </section>
        <section className="panel">
          <h3>{s.connected ? "Swiggy connected" : "Connect Swiggy"}</h3>
          <p>
            Only the search results come from Swiggy. Pool settings and
            fulfilment are part of the prototype.
          </p>
          {!s.connected ? (
            <a href="/connect" className="outline">
              Connect Swiggy <ArrowUpRight />
            </a>
          ) : (
            <button
              className="outline"
              onClick={async () => {
                await api("disconnect", {});
                load();
                R(null);
                select(null);
              }}
            >
              Disconnect Swiggy
            </button>
          )}
          {location.search.includes("failed") && (
            <p>Sign-in failed. Try again.</p>
          )}
        </section>
      </aside>
    </div>
  );
}
function Study({ db, s }) {
  const [choice, C] = use(""),
    [reason, R] = use(""),
    [done, D] = use(false),
    [rows, L] = use([]),
    [msg, S] = use(""),
    [busy, W] = use(false);
  async function results() {
    try {
      L(await api("results"));
    } catch {
      S("Could not load results.");
    }
  }
  useEffect(() => {
    results();
  }, []);
  return (
    <div className="grid">
      <section className="panel big">
        <Tag>Voluntary concept test</Tag>
        <h1>Which dinner would you pick?</h1>
        <p>
          Imagine you want a paneer roll tonight. The 9 PM drop at{" "}
          {current.name} needs {s.minimum}
          orders. If it falls short, you pay nothing.
        </p>
        {done ? (
          <>
            <div className="success">Response saved. Thank you!</div>
            <button
              className="outline"
              onClick={() => {
                C("");
                R("");
                D(false);
              }}
            >
              Next student
            </button>
          </>
        ) : (
          <>
            {Object.entries({
              Solo: "₹202 · Standard delivery to gate now",
              Drop: "₹152 · Scheduled pickup at gate",
              Runner: "₹167 · Scheduled delivery to Block A",
              None: "None of these",
            }).map(([k, v]) => (
              <button
                key={k}
                className={"outline wide " + (choice === k ? "pick" : "")}
                onClick={() => C(k)}
              >
                {v}
              </button>
            ))}
            <h3>What mattered most?</h3>
            <div className="filters">
              {["Price", "Timing", "Distance", "Trust", "Mess"].map((x) => (
                <button
                  key={x}
                  className={reason === x ? "sel" : ""}
                  onClick={() => R(x)}
                >
                  {x}
                </button>
              ))}
            </div>
            <p>
              By submitting, you agree to let Team coders use anonymous counts
              in this competition. We save your choices and date only. One
              response per student.
            </p>
            <button
              className="primary"
              disabled={!choice || !reason || busy}
              onClick={async () => {
                W(true);
                try {
                  await api("study", { choice, reason });
                  D(true);
                  await results();
                } catch {
                  S("Save failed. Please retry.");
                } finally {
                  W(false);
                }
              }}
            >
              Submit response
            </button>
          </>
        )}
        {msg}
      </section>
      <section className="panel">
        <h2>{rows.length} responses</h2>
        <p>All restaurants · {db}</p>
        {["Solo", "Drop", "Runner", "None"].map((x) => (
          <Row key={x} a={x} b={rows.filter((r) => r.choice === x).length} />
        ))}
        <a
          className="outline wide"
          href={
            "data:text/csv;charset=utf-8," +
            encodeURIComponent(
              "date,restaurant,minimum,capacity,choice,reason\n" +
                rows
                  .map((r) =>
                    [
                      r.date,
                      r.restaurant || "legacy",
                      r.minimum ?? "",
                      r.capacity ?? "",
                      r.choice,
                      r.reason,
                    ].join(","),
                  )
                  .join("\n"),
            )
          }
          download="campus-test.csv"
        >
          Export CSV
        </a>
        <p>
          Use only with consenting IIIT Bhubaneswar students. These are stated
          preferences.
        </p>
      </section>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);

function Guest({ s, n, act, busy, err }) {
  const [code, enter] = use("");
  const g = s.guest,
    locked = s.stage !== 0,
    cancelled = [7, 9].includes(s.stage);
  return (
    <main style={{ maxWidth: 800 }}>
      <section className="panel big">
        <Tag>Second student · IIIT Bhubaneswar</Tag>
        <h1>{current.name} · 9 PM</h1>
        <Row
          a={
            cancelled
              ? "Pool cancelled"
              : g?.collected
                ? "Collected"
                : s.gate
                  ? "Gate desk open"
                  : stages[Math.min(4, s.stage)]
          }
          b={n + " / " + s.capacity + " orders"}
        />
        <p>
          One dinner per student. Order by 8:30 PM. Pick up at Main Gate. Fewer
          than {s.minimum} orders means automatic cancellation at no charge.
        </p>
        {!g && !locked && n < s.capacity ? (
          dishesFor(s).map((m) => {
            const price = bill(
              menu.map((k) => Number(k.id === m.id)),
              modes[0],
            );
            return (
              <div className="chosen guest" key={m.id}>
                <div>
                  <Pic i={m.id} />
                </div>
                <div>
                  <b>{m.name}</b>
                  <p>
                    {money(m.price)} plus {money(price.total - price.food)} in
                    fees and tax
                  </p>
                </div>
                <button
                  className="add"
                  disabled={busy}
                  onClick={() => act("guestJoin", { dish: m.id })}
                >
                  Join · {money(price.total)}
                </button>
              </div>
            );
          })
        ) : !g ? (
          <p>Reservations closed.</p>
        ) : (
          <>
            <div className="success">
              {menu[g.items.indexOf(1)].name} ·{" "}
              {cancelled ? "No charge" : money(g.price.total)}
              <br />
              {cancelled
                ? "Cancelled"
                : g.collected
                  ? "Dinner collected"
                  : s.gate
                    ? "Pickup code " + g.otp
                    : "Reserved for Main Gate pickup"}
            </div>
            {!locked && (
              <button className="outline" onClick={() => act("guestLeave")}>
                Leave this pool
              </button>
            )}
            {s.gate && !g.collected && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  act("guestVerify", { code });
                }}
              >
                <label>
                  Gate desk simulation
                  <input
                    maxLength="4"
                    value={code}
                    placeholder="Enter pickup code"
                    onChange={(e) => enter(e.target.value)}
                  />
                </label>
                <button className="primary">Confirm guest pickup</button>
              </form>
            )}
          </>
        )}
        <p>Private simulation. No money changes hands. {s.db}</p>
        {err && <div role="alert">{err}</div>}
      </section>
    </main>
  );
}

function Limits({ s, act, n, busy }) {
  const [min, A] = use(String(s.minimum)),
    [cap, B] = use(String(s.capacity));
  const minimum = Number(min),
    capacity = Number(cap),
    changed = minimum !== s.minimum || capacity !== s.capacity;
  const issue = ![minimum, capacity].every(
    (v) => Number.isSafeInteger(v) && v > 0,
  )
    ? "Use positive whole numbers."
    : minimum > capacity
      ? "Minimum cannot exceed capacity."
      : capacity < n
        ? "Capacity must cover all " + n + " reservations."
        : (s.order || s.guest) && minimum > s.minimum
          ? "You can only lower the minimum after students join."
          : "";
  return (
    <form
      className="limits"
      onSubmit={(e) => {
        e.preventDefault();
        if (!issue && changed) act("settings", { minimum, capacity });
      }}
    >
      <div className="row">
        <h3>9 PM pool settings</h3>
        <Tag>{changed ? "Editing" : "Published"}</Tag>
      </div>
      <div className="pair">
        <label>
          Minimum orders
          <input
            type="number"
            value={min}
            min={1}
            onChange={(e) => A(e.target.value)}
            required
          />
          <em>Unlocks ₹0 delivery</em>
        </label>
        <label>
          Kitchen capacity
          <input
            type="number"
            value={cap}
            min={1}
            onChange={(e) => B(e.target.value)}
            required
          />
          <em>Maximum dinners you can serve</em>
        </label>
        <button disabled={!changed || !!issue || busy} className="primary">
          Save limits
        </button>
      </div>
      <p aria-live="polite" className={issue ? "issue" : ""}>
        {issue ||
          n +
            " reserved · " +
            Math.max(0, capacity - n) +
            " spots left · Settings lock at 8:30 PM"}
      </p>
      {s.batch > 0 && (
        <button
          type="button"
          className="clear"
          onClick={() => act("clearSamples")}
        >
          Clear {s.batch} sample orders
        </button>
      )}
    </form>
  );
}
