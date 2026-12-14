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
