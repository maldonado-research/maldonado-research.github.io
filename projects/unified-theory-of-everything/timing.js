// Thin display layer over export_response.py. No interpolation between delay settings.
(async () => {
  const box = document.querySelector('#timing-lab');
  const pick = id => box.querySelector('#tl-' + id);
  const delay = pick('delay'), gain = pick('gain'), svg = pick('plot');
  const response = await fetch('timing.csv');
  if (!response.ok) return;
  const rows = (await response.text()).trim().split(/\r?\n/).slice(1)
    .map(row => row.split(',').map(Number));
  if (rows.length !== 801 || rows.some((row, i) =>
    row.length !== 5 || !row.every(Number.isFinite) || row[0] !== i / 800)) return;

  // Smallest possible worst error for one scalar gain. See TIMING.md.
  const optimum = {};
  function best() {
    const k = Number(delay.value);
    if (optimum[k] === undefined) {
      let error = 0;
      for (let i=0; i<rows.length; ++i) {
        const a = rows[i];
        for (let j=0; j<i; ++j) {
          const b = rows[j], den = Math.abs(a[k]) + Math.abs(b[k]);
          if (den) error = Math.max(error, Math.abs(a[1]*b[k]-b[1]*a[k])/den);
        }
      }
      const lower = rows.filter(row => row[k]).map(row => -row[1]/row[k] - error/Math.abs(row[k]));
      optimum[k] = Math.max(...lower);
    }
    gain.value = optimum[k];
    render();
  }

  function draw(tag, attrs, label) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
    if (label !== undefined) node.textContent = label;
    svg.append(node);
  }
  function render() {
    const k = Number(delay.value), a = Number(gain.value);
    const quiet = rows.map(row => row[1]), total = rows.map(row => row[1]+a*row[k]);
    const peak = Math.max(...total.map(Math.abs));
    pick('value').textContent = a.toFixed(5) + '×';
    pick('peak').textContent = parseFloat((100*peak).toPrecision(4)) + '%';
    pick('cost').textContent = parseFloat((a*a).toPrecision(4)) + '×';
    gain.setAttribute('aria-valuetext', a.toFixed(5) + ' times original amplitude');
    svg.replaceChildren();
    const w = svg.clientWidth, right = w-17;
    if (w<120) return;
    const top = 100, bottom = Math.min(-25,25*Math.floor(4*Math.min(...total)));
    const x = t => 48 + (right-48)*t, y = p => 18 + 172*(top-p)/(top-bottom);
    const step = bottom < -50 ? 50 : 25;
    for (let p=top; p>=bottom; p-=step) {
      draw('line',{x1:48,x2:right,y1:y(p),y2:y(p),stroke:p ? '#d8ded1' : '#86968a'});
      draw('text',{x:41,y:y(p)+4,'text-anchor':'end'},p+'%');
    }
    for (const t of (w<300 ? [0,.5,1] : [0,.25,.5,.75,1])) {
      draw('text',{x:x(t),y:211,'text-anchor':'middle'},100*t+'%');
    }
    draw('text',{x:(right+48)/2,y:236,'text-anchor':'middle'},'Elapsed receiver time');
    function plot(v, color, width, dash) {
      draw('polyline',{points:v.map((num,i) => x(i/800)+','+y(100*num)).join(' '),
        fill:'none',stroke:color,'stroke-width':width,'stroke-dasharray':dash});
    }
    plot(quiet,'#245843',2,'6 4');
    plot(total,'#aa4d1f',2.8,'none');
    const i = total.findIndex(val => Math.abs(val) === peak);
    draw('circle',{cx:x(i/800),cy:y(100*total[i]),r:4.5,fill:'#aa4d1f',stroke:'white'});
  }
  delay.addEventListener('change',render);
  gain.addEventListener('input',render);
  gain.addEventListener('keydown',e => {
    if (['ArrowRight','ArrowUp','ArrowLeft','ArrowDown','PageUp','PageDown'].includes(e.key)) {
      e.preventDefault();
      const sign = ['ArrowRight','ArrowUp','PageUp'].includes(e.key) ? 1 : -1;
      gain.value = Number(gain.value) + sign * (e.key.startsWith('Page') ? .1 : .01);
      render();
    }
  });
  pick('best').addEventListener('click',best);
  pick('unit').addEventListener('click',() => {gain.value = 1; render();});
  box.hidden = false;
  new ResizeObserver(render).observe(svg);
  render();
})().catch(() => { document.querySelector('#timing-lab').hidden = true; });
