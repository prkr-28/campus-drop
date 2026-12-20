# Swiggy Campus Drop
Team coders, IIIT Bhubaneswar | Private Food for Thought 2.0 simulation

## Run locally

Use Node.js 24 and npm. From the source folder run `npm ci`, then `npm run dev`. Open http://localhost:4173 in Chrome or Edge. Subsequent starts can use `npm start` after building. To rebuild after changes, stop the server and run `npm run dev` again.

Use the supplied local .env or copy .env.example to .env and set MONGODB_URI to a dedicated MongoDB Atlas SRV connection string including a database name. Keep the file private. The database user needs read and write access to that database, and Atlas must allow the presenter's IP. The archive omits credentials. Without a URI the app explicitly runs as a disposable simulation in process memory. A configured but unreachable database causes startup to fail. MongoDB Atlas is the only database.

## Set a restaurant's limits

Choose a restaurant above the menu and open **Manage pool**. Each kitchen sets the smallest number of orders needed to run a free-delivery drop, plus the largest number it can prepare. Both are positive whole numbers. The minimum can equal capacity. Each restaurant has an independent menu, count, forecast, order, second guest seat, kitchen, cost scenario and handoff.

| Sample restaurant | Minimum | Capacity | Initial reservations |
| --- | ---: | ---: | ---: |
| Campus Kitchen | 12 | 24 | 11 |
| Roll Junction | 6 | 12 | 5 |
| Bowl House | 18 | 45 | 17 |

These are editable demonstration defaults. At the minimum, free delivery unlocks. Admissions stop at capacity and resume if someone leaves before cutoff. The pool must still meet the minimum at 8:30 PM. Below it, reservations cancel at no charge. A switch to standard delivery always requires explicit opt-in.

Save limits before cutoff. To experiment with a lower capacity, use **Clear sample orders**. The server protects existing student reservations and prevents raising the minimum after either student reserves. Reset dinner demo restores only the selected kitchen's original settings and simulated batch. It preserves other restaurants, proposals and campus research.

## Replay the walkthrough

1. Compare Roll Junction and Bowl House. Return to Campus Kitchen and reset its dinner demo. In Manage pool change the minimum to 13 and capacity to 18. Choose Save limits, then Student menu. Eleven have joined.
2. In Mess Sync select Skip dinner here. This sample estimates 17 dinners using 400 residents, a 12/21 skip share, a 1.25 exam multiplier and 6% conversion. The forecast cannot exceed kitchen capacity. Only confirmed orders are cooked.
3. Add a paneer roll, compare Standard (₹202) with gate pickup (₹152), then choose the hostel runner and join at ₹167. The minimum needs one more reservation.
4. Under Demo, add one student for free delivery. Add five more to test the full pool. Alternatively, open Invite hostel mates and use the second student link on this computer for an independent gate order in the same restaurant. All guest tabs for that restaurant share one seat. Adjust the simulated count accordingly.
5. In Demo choose Close pool at 8:30 PM. Start batch prep, dispatch the crate, arrive at the gate and hand it over. Open the runner job, accept and pick up. Read the student code, then return to Runner in Demo and confirm it. The simulated runner earns ₹15.
6. Under Ops, compare the ₹120 and ₹240 trip scenarios. At 18 orders, estimated contribution per ₹130 meal changes from ₹14.33 to ₹7.67. Every projection assumes one vehicle. Verify load limits before a real pilot.
7. In Food MCP, search for biryani under Restaurants or paneer roll under Dishes. Choose Plan pool, enter proposed limits and Save proposal. A shortlist entry does not make a restaurant a participant. No order, restaurant message or payment is sent.
8. To test cancellation, reset Roll Junction. Join the five sample students, then remove one simulated student and close the pool. The five remaining orders miss this kitchen's six-order minimum.

## What connects

- React and Vite serve the UI through Express. The server validates requests, recomputes prices and enforces state transitions. A version check prevents conflicting writes. Tabs poll every 3.5 seconds. Reload if a tab was asleep.
- MongoDB Atlas holds a separate synthetic session for each restaurant and a proposal shortlist in campus_drop_sessions and voluntary test answers in campus_drop_validation. Only the demo document resets. Use this private prototype on one presenter's computer. Roles, order codes and simulated payments are visible for demonstration. There is no production account separation.
- Food MCP uses an approximate campus location. Connect Swiggy starts OAuth via localhost. Tokens stay in process memory until disconnect or shutdown. The live walkthrough demonstrates [restaurant search](https://mcp.swiggy.com/builders/docs/reference/food/search_restaurants/) and [dish search](https://mcp.swiggy.com/builders/docs/reference/food/search_menu/). The separate full-menu API required a saved address during testing, so the UI uses location-based search only. It never retrieves saved addresses. Failed lookups are labelled as sample results. All drop menus, restaurant limits, fees and handoffs are simulations.
- Demo then Campus test records anonymous preferences only when submitted. Use a single response per consenting campus student. Export the CSV and report date, method and count. The simulated pool and Mess Sync data do not count as evidence.
- The companion slide uses /materials/video and /materials/source. Keep Campus-Drop.mp4 and Campus-Drop-Source.zip in a deliverables directory beside the campus-drop folder to use those links. They are local and unsuitable as external submission links.

## Tests

Run `npm test` for logic. With the server running, use `npm run e2e` to run the browser journey and capture test-results. It resets the shared demo. Set CHROME_PATH to your local browser executable if Chrome or Edge is installed elsewhere.

## Scope and privacy

The pilot evaluates independent restaurant batches at one desk for 9 PM. Volunteer verification, staffing, access rules, vehicle capacity, pickup timing, food handling and payouts all require validation before any field trial. The forecast is a simple scenario calculation. A staffed desk avoids locker investment. Grocery consolidation, a 25-order subsidy, automated photo interpretation and mixing meals from multiple kitchens on one trip are outside this pilot.

Keep competition materials private. The [official brief](https://www.foodforthoughtchallenge.in/) requires prior Swiggy approval for public publication or display.

