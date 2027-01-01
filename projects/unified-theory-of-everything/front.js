// The static figure stays available if the archived table cannot be loaded.
(async function () {
  "use strict";
  const byId = (id) => document.getElementById("front-" + id);
  const lab = byId("lab");
  if (!lab || !window.ResizeObserver) return;
  const response = await fetch(new URL("geometry.csv", document.currentScript.src));
  if (!response.ok) return;
  const rows = (await response.text()).trim().split(/\r?\n/);
  if (rows.shift() !== "x,r,core_fraction,baseline_I,change_I,relative_change_I,far_tide") return;
  const values = rows.map(row => row.split(",").map(Number));
  if (values.length !== 40 || !values.every((r,i) =>
    r.length === 7 && r.every(Number.isFinite) && Math.abs(r[0] - (1+(i+1)/200)) < 1e-12)) return;
  const svg = byId("plot");
  const edge = byId("edge");
  const buttons = Array.from(byId("jumps").querySelectorAll("button"));
  const minus = (s) => s.replaceAll("-", "−");
  const scale = (r) => r[6]*1e15;
  const x = fraction => 35 + (svg.clientWidth-57)*(fraction-.13)/.87;
  const y = a => 20+(12-a)*9;
  const color = a => a > 0 ? "#00695e" : a < 0 ? "#a93b15" : "#233f52";
  function draw(name,attrs,label) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key,val] of Object.entries(attrs)) node.setAttribute(key,val);
    if (label !== undefined) node.textContent = label;
    svg.appendChild(node);
  }
  function chart() {
    const current = values[edge.valueAsNumber-1];
    svg.replaceChildren();
    const width = svg.clientWidth;
    for (const a of [-8,-4,0,4,8,12]) {
      draw("line",{x1:35,x2:width-13,y1:y(a),y2:y(a),stroke:a ? "#d6e1e7" : "#758a99"});
      draw("text",{x:25,y:y(a)+4,fill:"#405664","text-anchor":"end"},minus(String(a)));
    }
    const ticks = width<410 ? [15,40,70,100] : [15,30,45,60,75,90,100];
    for (const t of ticks) draw("text",{x:x(t/100),y:228,fill:"#405664","text-anchor":"middle"}, t+"%");
    draw("line",{x1:x(current[2]),x2:x(current[2]),y1:10,y2:207,stroke:"#506879","stroke-dasharray":"4 4"});
    draw("polyline",{points:values.map(r=>[x(r[2]),y(scale(r))].join(",")).join(" "),
       fill:"none",stroke:"#174966","stroke-width":2});
    for (const r of values) draw("circle",{cx:x(r[2]),cy:y(scale(r)),r:3.6,fill:color(scale(r)),stroke:"#fff"});
    draw("circle",{cx:x(current[2]),cy:y(scale(current)),r:7,fill:color(scale(current)),stroke:"white","stroke-width":2});
    draw("circle",{cx:x(current[2]),cy:y(scale(current)),r:8,fill:"none",stroke:color(scale(current))});
  }
  function update() {
    const r = values[edge.valueAsNumber-1];
    const frac = (100*r[2]).toFixed(1)+"% of core";
    byId("frac").value = frac;
    edge.setAttribute("aria-valuetext",frac);
    byId("x").textContent = r[0].toFixed(3);
    const a = scale(r);
    const [significand, power] = r[6].toExponential(3).split("e");
    const exponent = Array.from(power, c => c==="-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]).join("");
    byId("value").textContent = a===0 ? "0" : (a>0?"+":"")+minus(significand)+" × 10"+exponent;
    byId("value").style.color = color(a);
    for (const b of buttons) b.setAttribute("aria-pressed",String(edge.value === b.dataset.row));
    chart();
  }
  edge.addEventListener("input",update);
  for (const b of buttons) b.addEventListener("click",() => {
    edge.value = b.dataset.row;
    update();
  });
  svg.addEventListener("click",e => {
    const pos = e.clientX - svg.getBoundingClientRect().left;
    const diff = values.map(r=>Math.abs(x(r[2])-pos));
    edge.value = 1+diff.indexOf(Math.min(...diff));
    update();
  });
  lab.hidden = false;
  new ResizeObserver(chart).observe(svg);
  update();
})().catch(() => {const panel=document.getElementById("front-lab"); if (panel) panel.hidden=true;});
