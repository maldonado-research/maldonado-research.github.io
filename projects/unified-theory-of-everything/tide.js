// Published sample indices and rounded display weights from check_design.py.
// The exact threshold and drift cancellation are certified in rational arithmetic.
(() => {
  "use strict";
  const lab = document.getElementById("tide-lab");
  if (!lab) return;
  const field = name => document.getElementById("tide-" + name);
  const chart = field("weights");
  const profiles = field("profiles"), drift = field("drift"), error = field("error");
  const cases = {
    "3": {
      rows: [46,59,68,75,79,80], ppm: 0.96400234155,
      weights: [-0.4033481547259825,0.17868481573946757,-0.12384720869421993,0.10225807778680857,-0.12123463912086323,0.0706271039326582]
    },
    "3d": {
      rows: [0,32,49,60,69,75,79,80], ppm: 0.67246349288,
      weights: [-0.05389333583147147,0.191016032858581,-0.22206859906341322,0.14393443004329148,-0.11357403435024542,0.10158273360267595,-0.1104640307548699,0.0634668034954516]
    },
    "4": {
      rows: [53,63,70,76,79,80], ppm: 0.04433541155,
      weights: [-0.1508834803478106,0.1735857644463192,-0.17174403866308,0.18017756589563474,-0.2124705561590774,0.11113859448807809]
    },
    "4d": {
      rows: [0,41,54,63,70,76,79,80], ppm: 0.04213852646,
      weights: [-0.01109487391326238,0.0768265054842262,-0.1487514487088488,0.16840732132075656,-0.1552253468344612,0.15828780051035393,-0.1849283305434276,0.09647837268466332]
    }
  };
  const selected = () => cases[profiles.value + (drift.checked ? "d" : "")];

  // Check each signed rule against every allowed unit-peak column in the CSV.
  function compare(table) {
    for (const [key, design] of Object.entries(cases)) {
      const {rows, weights, ppm} = design;
      const dot = f => rows.reduce((total, r, i) => total + weights[i]*f(r), 0);
      const scores = [];
      for (let col=1; col<=2*Number(key[0]); ++col) {
        const sign = col === 7 || col < 4 ? 1 : -1;
        scores.push(sign*dot(r => table[r][col]/table[80][col])*1e6);
      }
      const value = Math.min(...scores);
      if (!Number.isFinite(value) || Math.abs(value-ppm)>1e-7) throw Error("Changed signals");
      design.observed = value;
    }
  }

  function draw() {
    const width = Math.max(140,chart.clientWidth);
    const x = r => 10 + (width-20)*r/80;
    const y0 = 74;
    const {rows,weights} = selected();
    const max = Math.max(...weights.map(Math.abs));
    chart.replaceChildren();
    chart.setAttribute("viewBox","0 0 " + width + " 185");
    const node = (name,attrs,parent=chart) => {
      const item = document.createElementNS("http://www.w3.org/2000/svg",name);
      for (const [attr,value] of Object.entries(attrs)) item.setAttribute(attr,value);
      parent.append(item);
      return item;
    };
    node("path",{d:"M10 74H"+(width-10),stroke:"#bac1bc"});
    for (let i=0; i<=80; ++i) {
      node("path",{d:"M"+x(i)+" 147v"+(i%20 ? 4 : 9),stroke:"#76817a"});
      if (i%20===0) {
        node("text",{x:x(i),y:173,fill:"#4d5d57","text-anchor":"middle"}).textContent=i/80;
      }
    }
    rows.forEach((row,i) => {
      const w = weights[i];
      const g = node("g",{class:w>0?"td-add":"td-sub","data-index":row});
      const cx = x(row), cy = y0-66*w/max;
      node("title",{},g).textContent="Time " + row/80 + ", weight " + w.toPrecision(5);
      node("line",{x1:cx,x2:cx,y1:y0,y2:cy,stroke:"currentColor","stroke-width":2},g);
      if (w>0) node("circle",{cx,cy,r:4,fill:"currentColor"},g);
      else node("rect",{x:cx-4,y:cy-4,width:8,height:8,fill:"currentColor"},g);
    });
  }

  function update() {
    const {rows,weights,observed,ppm} = selected();
    field("count").textContent = rows.length;
    field("few").textContent = observed.toFixed(6) + " ppm";
    field("all").textContent = ppm.toFixed(6) + " ppm";
    const fits = Number(error.value) < ppm;
    lab.querySelector(".td-outcome").classList.toggle("td-caution",!fits);
    field("result").textContent = "At " + error.value + " ppm, " + (fits ?
      "the selected readings still distinguish the two laws for every allowed mixture." :
      "some mixtures can give identical readings under the two laws, even with all 81 times.");
    const times = positive => rows.filter((_,i) => (weights[i]>0)===positive).map(r => r/80).join(", ");
    field("times").textContent = "Add at " + times(true) + ". Subtract at " + times(false) + ".";
    draw();
  }

  async function start() {
    const response = await fetch("tide.csv");
    if (!response.ok) return;
    const raw = (await response.text()).trim().replace(/\r\n/g,"\n");
    const [header,...lines] = raw.split("\n");
    if (header!=="Y,fast_inner,fast_middle,fast_outer,memory_inner,memory_middle,memory_outer,fast_extra,memory_extra" || lines.length!==81) return;
    const table = lines.map(line => line.split(",").map(value => value.trim() ? Number(value) : NaN));
    if (!table.every((row,i) => row.length===9 && Math.abs(row[0]-i/80)<1e-14 &&
      row.slice(1).every((v,j) => Number.isFinite(v) && (i ? v>table[i-1][j+1] : v===0)))) return;
    compare(table);
    for (const control of [profiles,drift,error]) control.addEventListener("change",update);
    lab.hidden = false;
    update();
    if ("ResizeObserver" in window) new ResizeObserver(draw).observe(chart);
    else window.addEventListener("resize",draw);
  }
  start().catch(() => { lab.hidden = true; });
})();
