// Compare wall histories for two clouds assembled from the published profiles.
(() => {
  "use strict";
  const lab = document.querySelector("#quiet-lab");
  if (!lab) return;

  const byId = id => lab.querySelector("#quiet-" + id);
  const comparison = byId("pair");
  const slider = byId("time");
  const plot = lab.querySelector("svg");
  const degreeButtons = Array.from(lab.querySelectorAll("[data-degree]"));
  const viewButtons = Array.from(lab.querySelectorAll("[data-view]"));
  const degrees = [20, 48, 96];
  const colors = {A: "var(--qa)", B: "var(--qb)", gap: "var(--qgap)"};
  const superscript = n => Array.from(String(n), c => c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]).join("");
  const format = n => {
    if (n === 0) return "0";
    const [m, e] = n.toExponential(3).split("e");
    return m.replace("-", "−") + " × 10" + superscript(+e);
  };
  const clock = t => t.toFixed(6).replace(/\.?0+$/, "");
  const abs = n => n < 0n ? -n : n;
  let times, profiles, fitted, curves, mark;
  let degree = 20, view = "both";

  // The fit is ill-conditioned. Treat the stored decimals as integers in
  // units of 10^-80 through both the determinant and the A minus B subtraction.
  const unit = 10n ** 80n;
  function integer(value) {
    const m = /^(-?\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(value);
    if (!m) throw new Error("Invalid wall column");
    const n = 80 + Number(m[3] || 0) - (m[2] || "").length;
    if (n < 0 || n > 80) throw new Error("Unexpected decimal scale");
    return BigInt(m[1] + (m[2] || "")) * 10n ** BigInt(n);
  }

  function solve() {
    // Force equal final values at degrees 20 and 96, with A outer fixed at 1.
    const [x, y, z] = profiles[20].at(-1);
    const [a, b, c] = profiles[96].at(-1);
    const den = x*b - a*y;
    const inner = y*c - b*z;
    const middle = x*c - a*z;
    if (!(0n < inner && inner < middle && middle < den)) throw new Error("Unexpected fit");
    return {inner, middle, den};
  }

  function clouds() {
    let {inner, middle, den} = fitted;
    if (comparison.value === "round") {
      const rounded = n => (10000n*n + den/2n) / den;
      inner = rounded(inner);
      middle = rounded(middle);
      den = 10000n;
    }
    const A = [inner, 0n, den];
    if (comparison.value === "swap") A.reverse();
    return {A, B: [0n, middle, 0n], den};
  }

  function histories(rows, {A, B, den}) {
    const peak = rows.flat().reduce((p, n) => abs(n) > p ? abs(n) : p, 0n);
    const result = {A: [], B: [], gap: [], peak: 0};
    const dot = (r, w) => r[0]*w[0] + r[1]*w[1] + r[2]*w[2];
    for (const row of rows) {
      const a = dot(row, A), b = dot(row, B);
      result.A.push(Number(a) / Number(3n*den*unit));
      result.B.push(Number(b) / Number(3n*den*unit));
      const gap = Number(a-b) / Number(3n*den*peak);
      result.gap.push(gap);
      result.peak = Math.max(result.peak, Math.abs(gap));
    }
    if (!Number.isFinite(result.peak) || !result.peak) throw new Error("Missing comparison");
    return result;
  }

  function updatePair() {
    const pair = clouds();
    const shares = [...pair.A, ...pair.B];
    lab.querySelectorAll("td").forEach((td, i) => {
      const pct = 100 * Number(shares[i]) / Number(pair.den);
      td.style.setProperty("--share", pct + "%");
      td.textContent = +pct.toFixed(3) + "%";
    });
    byId("note").textContent = {
      fit: "We matched the final readings at degrees 20 and 96. The percentages shown are rounded. Choose A − B to magnify the small difference.",
      round: "Rounding the fitted shares to the nearest hundredth of a percentage point breaks the match. Choose A − B to see how the gap changes.",
      swap: "Cloud A has the same total stiff mass as in the fitted pair. Exchanging its inner and outer shares changes the response."
    }[comparison.value];
    curves = {};
    for (const n of degrees) curves[n] = histories(profiles[n], pair);
    byId("all").textContent = format(Math.max(...degrees.map(n => curves[n].peak)));
  }

  function inspect() {
    const i = +slider.value;
    byId("clock").textContent = clock(times[i]);
    const readings = mark(i);
    byId("values").replaceChildren(...readings);
    const label = readings.map(item => item.textContent).join(", ");
    slider.setAttribute("aria-valuetext", "Receiver time " + clock(times[i]) + ", " + label);
  }

  function draw() {
    const keys = view === "both" ? ["A", "B"] : [view];
    const shown = keys.flatMap(k => curves[degree][k]);
    const lo = Math.min(0, ...shown), hi = Math.max(0, ...shown);
    const largest = Math.max(-lo, hi);
    const power = Math.floor(Math.log10(largest));
    const scale = 10 ** power;
    const step = Math.ceil(largest / scale) / 4;
    const bottom = Math.floor(lo / scale / step);
    const top = Math.ceil(hi / scale / step);
    const width = Math.max(175, plot.clientWidth);
    const x = i => 46 + (width - 55) * times[i] / times.at(-1);
    const y = v => 12 + (top - v / scale / step) * 170 / (top - bottom);
    const label = view === "gap" ? "Normalized gap (A − B)" : "Wall expansion contrast";
    byId("axis").textContent = label + "  × 10" + superscript(power);
    plot.setAttribute("viewBox", "0 0 " + width + " 220");
    plot.setAttribute("aria-label", label + " at degree " + degree + ", " + keys.join(" and ") +
      ". Peak magnitude " + format(largest) + ". Inspect the curve with the receiver time slider.");
    plot.replaceChildren();

    function add(tag, attrs, text) {
      const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      if (text !== undefined) el.textContent = text;
      plot.appendChild(el);
      return el;
    }
    for (let k = bottom; k <= top; k++) {
      const h = y(k * step * scale);
      add("line", {x1: x(0), x2: x(times.length-1), y1: h, y2: h, stroke: k ? "#d6ded9" : "#82948b"});
      add("text", {x: 39, y: h+4, "text-anchor": "end"}, String(k*step).replace("-", "−"));
    }
    const ticks = width < 365 ? 2 : 4;
    for (let j = 0; j <= ticks; j++) {
      const i = j * (times.length - 1) / ticks;
      const align = j === ticks ? "end" : j ? "middle" : "start";
      add("text", {x: x(i), y: 207, "text-anchor": align}, clock(times[i]));
    }
    for (const k of keys) {
      const points = curves[degree][k].map((v, i) => x(i).toFixed(4) + "," + y(v).toFixed(4)).join(" ");
      add("polyline", {
        points, fill: "none", stroke: colors[k], "stroke-width": k === "A" ? 3 : 2.5,
        "stroke-dasharray": k === "B" ? "7 5" : "none", "stroke-linejoin": "round", "data-line": k
      });
    }
    const bar = add("line", {y1: 12, y2: 182, stroke: "#82948b", "stroke-dasharray": "3 4"});
    const dots = keys.map(k => add("circle", {r: k === "A" ? 5 : 3.5, fill: colors[k], stroke: "white"}));
    mark = i => {
      bar.setAttribute("x1", x(i));
      bar.setAttribute("x2", x(i));
      return keys.map((k, j) => {
        const value = curves[degree][k][i];
        dots[j].setAttribute("cx", x(i));
        dots[j].setAttribute("cy", y(value));
        const el = document.createElement("span");
        el.style.color = colors[k];
        el.textContent = (k === "gap" ? "Gap" : k) + "  " + format(value);
        return el;
      });
    };
    inspect();
  }

  function update() {
    degreeButtons.forEach(b => b.setAttribute("aria-pressed", +b.dataset.degree === degree));
    viewButtons.forEach(b => b.setAttribute("aria-pressed", b.dataset.view === view));
    byId("degree").textContent = degree;
    byId("peak").textContent = format(curves[degree].peak);
    draw();
  }

  async function initialize() {
    const response = await fetch("signals.csv");
    if (!response.ok) throw new Error("No simulation data");
    const lines = (await response.text()).trim().split(/\r?\n/);
    const header = lines.shift().split(",");
    const data = lines.map(line => line.split(","));
    times = data.map(row => Number(row[header.indexOf("time")] || NaN));
    if (times.length !== 161 || times.some((t, j) => !Number.isFinite(t) || Math.abs(t - j*5e-6) > 1e-15)) {
      throw new Error("Unexpected time grid");
    }
    profiles = {};
    for (const n of degrees) {
      const cols = ["inner", "middle", "outer"].map(p => header.indexOf(n + "_wall_" + p));
      profiles[n] = data.map(row => cols.map(c => integer(row[c])));
    }
    fitted = solve();
    updatePair();
    comparison.addEventListener("change", () => { updatePair(); update(); });
    for (const b of degreeButtons) b.addEventListener("click", () => { degree = +b.dataset.degree; update(); });
    for (const b of viewButtons) b.addEventListener("click", () => { view = b.dataset.view; update(); });
    slider.addEventListener("input", inspect);
    lab.hidden = false;
    update();
    if ("ResizeObserver" in window) new ResizeObserver(draw).observe(plot);
    else window.addEventListener("resize", draw);
  }
  initialize().catch(() => { lab.hidden = true; });
})();
