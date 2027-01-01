// Read just the numeric table from the research archive. Keep the report usable offline.
(() => {
  const panel = document.getElementById("coupled-lab");
  if (!panel) return;
  const byId = (id) => document.getElementById("cp-" + id);
  const number = (n) => {
    const [m, e] = n.toExponential(6).split("e");
    const power = Array.from(e, (c) => c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]).join("");
    return m.replace("-", "−") + " × 10" + power;
  };
  async function start() {
    const response = await fetch("refined.csv");
    if (!response.ok) return;
    const [header, ...rows] = (await response.text()).trim().split(/\r?\n/);
    const keys = header.split(",");
    const values = rows.map((line) => {
      const fields = line.split(",").map(Number);
      return Object.fromEntries(keys.map((key, i) => [key, fields[i]]));
    });
    const points = new Map();
    for (const row of values) {
      const key = [row.x, row.D, row.radius < 7 ? 0 : 1].join("/");
      if (![row.first, row.feedback, row.full, row.radius].every(Number.isFinite) ||
          row.res !== 32 || !row.first || !row.full || points.has(key)) return;
      points.set(key, row);
    }
    const controls = ["x", "time", "station"].map(byId);
    if (points.size !== 40) return;
    for (const x of controls[0].options) {
      for (const d of controls[1].options) {
        for (const r of controls[2].options) {
          if (!points.has([+x.value, +d.value, +r.value].join("/"))) return;
        }
      }
    }
    function update() {
      const row = points.get(controls.map((item) => Number(item.value)).join("/"));
      for (const k of ["first", "feedback", "full"]) byId(k).textContent = number(row[k]);
      const verb = Math.abs(row.full) > Math.abs(row.first) ? "increases" : "reduces";
      const fraction = 100 * Math.abs(row.feedback / row.first);
      byId("share").textContent = "Feedback " + verb + " the size of the one-pass difference by " +
        fraction.toPrecision(3) + "%.";
    }
    controls.forEach((item) => item.addEventListener("change", update));
    update();
    panel.hidden = false;
  }
  start().catch(() => { panel.hidden = true; });
})();
