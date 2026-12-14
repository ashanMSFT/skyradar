import test from "node:test";
import assert from "node:assert/strict";
import { distanceKm, bearingDeg, boundingBox, radarPosition, cardinal } from "../js/geo.js";

const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

test("distance: one degree of latitude is ~111.2 km", () => {
  near(distanceKm(0, 0, 1, 0), 111.19, 0.1);
});

test("bearing: cardinal directions", () => {
  near(bearingDeg(0, 0, 1, 0), 0);
  near(bearingDeg(0, 0, 0, 1), 90);
  near(bearingDeg(0, 0, -1, 0), 180);
  near(bearingDeg(0, 0, 0, -1), 270);
});

test("boundingBox contains the circle and clamps at the poles", () => {
  const b = boundingBox(50, 10, 100);
  assert.ok(b.lamin < 50 && b.lamax > 50 && b.lomin < 10 && b.lomax > 10);
  assert.equal(boundingBox(89.9, 0, 500).lamax, 90);
});

test("radarPosition: east is +x, north is -y", () => {
  const e = radarPosition(0, 0, 0, 0.5, 111.19);
  assert.ok(e.x > 0 && Math.abs(e.y) < 1e-9);
  const n = radarPosition(0, 0, 0.5, 0, 111.19);
  assert.ok(n.y < 0 && Math.abs(n.x) < 1e-9);
  assert.ok(radarPosition(0, 0, 2, 0, 100).r > 1);
});

test("cardinal wraps around", () => {
  assert.equal(cardinal(359), "N");
  assert.equal(cardinal(90), "E");
  assert.equal(cardinal(225), "SW");
});
