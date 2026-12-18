// The curves are stored outputs of five forward solutions on the same grid.
(() => {
  const lab = document.querySelector('#shared-lab');
  if (!lab) return;
  const svg = lab.querySelector('svg');
  const controls = [...lab.querySelectorAll('button')];
  const compare = lab.querySelector('input');
  const peak = lab.querySelector('output');
  const units = lab.querySelector('.sh-units');
  let index = 3;
  const set = (name, attrs, text) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attrs).forEach(([key, value]) => e.setAttribute(key, value));
    if (text) e.textContent = text;
    svg.append(e);
  };
  async function start() {
    const res = await fetch('shared.csv');
    if (!res.ok) throw Error('Unavailable data');
    const rows = (await res.text()).trim().split(/\r?\n/).slice(1).map(line => line.split(',').map(Number));
    if (rows.length !== 801 || !rows.every(r => r.length === 7 && r.every(Number.isFinite))) {
      throw Error('Invalid data');
    }
    function render() {
      controls.forEach((c,i) => c.setAttribute('aria-pressed', i===index));
      const col = 2 + index;
      const max = Math.max(...rows.map(r => Math.abs(r[col])));
      const full = compare.checked;
      const ppm = index===0 && !full;
      const scale = ppm ? 1e6 : 100;
      const top = full ? 100 : [.4,.04,.4,4,20][index];
      const suffix = ppm ? ' ppm' : '%';
      peak.textContent = (max * scale).toFixed(ppm ? 3 : [8,4,3,2,2][index]) + suffix;
      units.textContent = ppm ? 'Parts per million of the quiet peak' : 'Percent of the quiet peak';
      lab.querySelector('.sh-key span').hidden = !full;
      svg.setAttribute('aria-label', 'Shift ' + controls[index].textContent + '. Peak residual ' + peak.textContent +
        ' of the quiet peak. The remaining difference grows toward the end of the interval.');
      const width = Math.max(svg.clientWidth,220);
      const x = v => 52 + v / rows[800][0] * (width-66);
      const y = v => 211 - 196 * v / top;
      svg.replaceChildren();
      svg.setAttribute('viewBox','0 0 '+width+' 245');
      for (let i=0;i<=4;i++) {
        const v = top*i/4;
        set('line',{x1:x(0),x2:width-14,y1:y(v),y2:y(v),stroke:'#d8ded1'});
        set('text',{x:43,y:y(v)+4,'text-anchor':'end'},String(+v.toFixed(2)));
      }
      for (let i=0;i<=4;i++) {
        set('text',{x:x(i/4),y:232,'text-anchor':'middle'},String(i/4));
      }
      const curve = (c,stroke,dash) => {
        const points = rows.map(row => x(row[0]).toFixed(2)+','+y(scale*row[c]).toFixed(3)).join(' ');
        set('polyline',{points,fill:'none',stroke,'stroke-width':dash?2:3,'stroke-dasharray':dash||'none'});
      };
      if (full) curve(1,'#245843','6 5');
      curve(col,'#aa4d1f');
      set('circle',{cx:x(rows[800][0]),cy:y(scale*rows[800][col]),r:4,fill:'#aa4d1f'});
    }
    controls.forEach((c,i) => c.addEventListener('click',() => {index=i;render();}));
    compare.addEventListener('change',render);
    lab.hidden = false;
    render();
    new ResizeObserver(render).observe(svg);
    document.querySelector('#shared-static').hidden = true;
  }
  start().catch(() => { lab.hidden = true; });
})();
