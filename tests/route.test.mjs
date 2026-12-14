import test from "node:test";
import assert from "node:assert/strict";
import { routeRows } from "../js/aircraft.js";

test("routeRows formats departure and arrival", () => {
  const rows = routeRows({
    departure: { icao: "KDFW", iata: "DFW", name: "Dallas Fort Worth International Airport" },
    arrival: { icao: "KORD", iata: null, name: null },
  });
  assert.deepEqual(rows, [
    ["Departure", "DFW / KDFW – Dallas Fort Worth International Airport"],
    ["Arrival", "KORD"],
  ]);
});

test("routeRows handles unknown route", () => {
  assert.deepEqual(routeRows(null), []);
});

test("routeRows lists every stop for multi-leg routes", () => {
  const a = { icao: "KDFW", iata: "DFW" };
  const b = { icao: "KORD", iata: "ORD" };
  assert.deepEqual(routeRows({ departure: a, arrival: a, stops: [a, b, a] }), [["Route", "DFW → ORD → DFW"]]);
});
