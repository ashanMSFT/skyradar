import test from "node:test";
import assert from "node:assert/strict";
import { airlineCodeFromCallsign, aircraftRows } from "../js/aircraft.js";

test("airline code comes from airline-style callsigns only", () => {
  assert.equal(airlineCodeFromCallsign("UAL1234"), "UAL");
  assert.equal(airlineCodeFromCallsign(" aal7 "), "AAL");
  assert.equal(airlineCodeFromCallsign("N673JD"), null);
  assert.equal(airlineCodeFromCallsign(""), null);
});

test("aircraftRows combines metadata and callsign fallback", () => {
  const rows = aircraftRows(
    { manufacturer: "Boeing", model: "737-800", typecode: "B738", registration: "N123UA",
      operator: "United Airlines", operatorIcao: "UAL", operatorIata: "UA" },
    "UAL12",
  );
  assert.deepEqual(rows, [
    ["Aircraft", "Boeing 737-800"],
    ["Type code", "B738"],
    ["Registration", "N123UA"],
    ["Airline", "United Airlines (UAL / UA)"],
  ]);
  assert.deepEqual(aircraftRows(null, "DAL45"), [["Airline", "DAL"]]);
  assert.deepEqual(aircraftRows(null, "N673JD"), []);
});
