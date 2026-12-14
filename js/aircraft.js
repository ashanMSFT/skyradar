/**
 * ICAO airline designator from a flight callsign: three letters followed by a
 * digit (e.g. "UAL123" -> "UAL"). Private registrations such as "N673JD" return null.
 */
export function airlineCodeFromCallsign(callsign) {
  const m = /^([A-Z]{3})\d/.exec((callsign || "").trim().toUpperCase());
  return m ? m[1] : null;
}

/** Display rows for the aircraft-type / operator section of the details panel. */
export function aircraftRows(meta, callsign) {
  const rows = [];
  if (meta) {
    const type = [meta.manufacturer, meta.model].filter(Boolean).join(" ");
    if (type) rows.push(["Aircraft", type]);
    if (meta.typecode) rows.push(["Type code", meta.typecode]);
    if (meta.registration) rows.push(["Registration", meta.registration]);
  }
  const code = meta?.operatorIcao || airlineCodeFromCallsign(callsign);
  const name = meta?.operator || meta?.owner;
  if (name || code) {
    const codes = [code, meta?.operatorIata].filter(Boolean).join(" / ");
    rows.push([code ? "Airline" : "Operator", name ? (codes ? `${name} (${codes})` : name) : codes]);
  }
  return rows;
}

/**
 * Departure / arrival rows, e.g. "DFW / KDFW – Dallas Fort Worth International Airport".
 * Multi-leg routes (the callsign flies several legs a day, often out and back) can't tell
 * which leg is active, so they are shown as a single "Route" row listing every stop.
 */
export function routeRows(route) {
  if (!route) return [];
  const code = (a) => a.iata || a.icao;
  const fmt = (a) => {
    if (!a) return null;
    const codes = [a.iata, a.icao].filter(Boolean).join(" / ");
    return a.name ? `${codes} – ${a.name}` : codes;
  };
  if (route.stops && route.stops.length > 2) {
    return [["Route", route.stops.map(code).join(" → ")]];
  }
  const rows = [];
  const dep = fmt(route.departure);
  const arr = fmt(route.arrival);
  if (dep) rows.push(["Departure", dep]);
  if (arr) rows.push(["Arrival", arr]);
  return rows;
}
