// Read the six signed coefficients directly from the published simulation.
(() => {
  "use strict";
  const lab = document.querySelector("#compression-lab");
  if (!lab) return;
  const select = lab.querySelector("#compression-profile");
  const slider = lab.querySelector("#compression-time");
  const plot = lab.querySelector("svg");
  const buttons = Array.from(lab.querySelectorAll("button[data-mode]"));
  const jumps = Array.from(lab.querySelectorAll(".cr-jumps button"));
  const states = {
    prepared: {description: "The initial compression and its rate of change are both zero.", power: -21, nodes: [253, 304, 320]},
    fixed: {description: "The initial displacement and coordinate velocity are both zero.", power: -11, nodes: [229, 297, 320]}
  };
  const superscript = n => String(n).split("").map(c => c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]).join("");
  const scientific = value => {
    if (value === 0) return "0";
    const [mantissa, exponent] = value.toExponential(3).split("e");
    return mantissa.replace("-", "−") + " × 10" + superscript(+exponent);
  };
  const peak = a => Math.max(...a.map(Math.abs));
  const clock = t => t.toFixed(7).replace(/\.?0+$/, "");
  const samples = {};
  let times, cursor, mode = "prepared";
  const series = key => samples[key + "_" + select.value + "_expansion"];

  function inspect() {
    const i = +slider.value;
    const t = clock(times[i]);
    const shown = scientific(series(mode)[i]);
    lab.querySelector("#compression-clock").textContent = t;
    lab.querySelector("#compression-value").textContent = shown;
    slider.setAttribute("aria-valuetext", "Receiver time " + t + ", difference " + shown);
    jumps.forEach((button, j) => {
      if (states[mode].nodes[j] === i) button.setAttribute("aria-current", "time");
      else button.removeAttribute("aria-current");
    });
    cursor(i);
  }

  function draw() {
    const y = series(mode);
    const unit = 10 ** states[mode].power;
    const width = Math.max(160, plot.clientWidth);
    const left = 29;
    const x = i => left + (width - left - 10) * times[i] / times[times.length - 1];
    const height = v => 16 + (6 - v) * 24;
    plot.setAttribute("viewBox", "0 0 " + width + " 220");
    plot.setAttribute("aria-label",
      "Signed expansion difference for " + select.selectedOptions[0].text.trim() +
      ", " + states[mode].description + " Values range from " + scientific(Math.min(...y)) +
      " to " + scientific(Math.max(...y)) + ". The dot follows the time slider.");
    plot.replaceChildren();
    function add(tag, attrs, label) {
      const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
      if (label !== undefined) el.textContent = label;
      plot.appendChild(el);
      return el;
    }
    for (const tick of [6, 4, 2, 0, -1]) {
      add("line", {x1: left, x2: width - 10, y1: height(tick), y2: height(tick),
                   stroke: tick === 0 ? "#698390" : "#d9e3e8"});
      add("text", {x: left - 7, y: height(tick) + 4, "text-anchor": "end"},
          String(tick).replace("-", "−"));
    }
    const ticks = width < 380 ? 2 : 4;
    for (let j = 0; j <= ticks; j++) {
      const i = j * (times.length - 1) / ticks;
      add("text", {x: x(i), y: 207, "text-anchor": j === ticks ? "end" : "middle"}, clock(times[i]));
    }
    for (const i of states[mode].nodes) {
      add("line", {x1: x(i), x2: x(i), y1: 16, y2: 184, stroke: "#9caebb", "stroke-dasharray": "1 3"});
    }
    const points = y.map((v, i) => x(i).toFixed(4) + "," + height(v / unit).toFixed(5)).join(" ");
    add("polyline", {points, fill: "none", stroke: "var(--curve)",
                     "stroke-width": 2.5, "stroke-linejoin": "round"});
    const rule = add("line", {y1: 16, y2: 184, stroke: "#698390", "stroke-dasharray": "3 4"});
    const dot = add("circle", {r: 5, fill: "var(--curve)", stroke: "#fff", "stroke-width": 1.5});
    cursor = i => {
      rule.setAttribute("x1", x(i));
      rule.setAttribute("x2", x(i));
      dot.setAttribute("cx", x(i));
      dot.setAttribute("cy", height(y[i] / unit));
    };
    inspect();
  }

  function update() {
    lab.dataset.mode = mode;
    jumps.forEach((button, j) => {
      const index = states[mode].nodes[j];
      button.textContent = clock(times[index]);
      button.setAttribute("aria-label", "Reading " + (j + 1) + " at time " + button.textContent);
    });
    for (const button of buttons) button.setAttribute("aria-pressed", button.dataset.mode === mode);
    const ratio = peak(series("fixed")) / peak(series("prepared"));
    lab.querySelector("#compression-ratio").textContent = (ratio / 1e9).toPrecision(4) + " billion";
    lab.querySelector("#compression-detail").textContent = states[mode].description;
    lab.querySelector("#compression-peak").textContent = scientific(peak(series(mode)));
    lab.querySelector("#compression-unit").textContent = "× 10" + superscript(states[mode].power);
    draw();
  }

  async function initialize() {
    const file = await fetch("response.csv");
    if (!file.ok) throw new Error("Unavailable simulation data");
    // The numerical export is a plain table without quoting or embedded commas.
    const lines = (await file.text()).trim().split(/\r?\n/);
    const header = lines.shift().split(",");
    const records = lines.map(line => line.split(",").map(v => v.trim() ? Number(v) : NaN));
    times = records.map(row => row[header.indexOf("proper_time")]);
    if (times.length !== 321 || times.some((v, i) => !Number.isFinite(v) || Math.abs(v - i * 2.5e-6) > 1e-15)) {
      throw new Error("Unexpected time grid");
    }
    for (const [key, state] of Object.entries(states)) {
      for (const option of select.options) {
        const name = key + "_" + option.value + "_expansion";
        const column = header.indexOf(name);
        const values = records.map(row => row[column]);
        const unit = 10 ** state.power;
        if (values.some(v => !Number.isFinite(v) || v < -unit || v > 6 * unit) || !peak(values)) {
          throw new Error("Unexpected expansion data");
        }
        samples[name] = values;
      }
    }
    for (const button of buttons) {
      button.addEventListener("click", () => {
        mode = button.dataset.mode;
        update();
      });
    }
    jumps.forEach((button, j) => button.addEventListener("click", () => {
      slider.value = states[mode].nodes[j];
      inspect();
    }));
    select.addEventListener("change", update);
    slider.addEventListener("input", inspect);
    lab.hidden = false;
    update();
    if ("ResizeObserver" in window) new ResizeObserver(draw).observe(plot);
    else window.addEventListener("resize", draw);
  }

  // Keep the static plot if the table cannot be fetched or lies outside the plotted scales.
  initialize().catch(() => { lab.hidden = true; });
})();
