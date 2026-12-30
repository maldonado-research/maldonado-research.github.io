(() => {
  const lab = document.getElementById('vel-lab');
  const get = name => document.getElementById('vel-' + name);
  const plot = get('plot'), slider = get('slider'), mode = get('mode');
  // Each row gives x and the contrast at alpha = 1/8 in trillionths of central density.
  const data = [
    [1.0, 12.647039831306751, 8.431359887537834, 33.725439550151336],
    [1.005, 9.486045093437525, 4.471800628330478, 11.491566607668533],
    [1.01, 7.065491954687251, 1.8900398614208576, -0.5684958104849938],
    [1.015, 5.22387231094765, 0.28341696231450936, -6.1793284300868825],
    [1.02, 3.832250223886609, -0.6480789424224201, -7.9153442392266795],
    [1.025, 2.788234103821148, -1.124934888573442, -7.507172987521286],
    [1.03, 2.0109649222732187, -1.3066206907841686, -6.077007063612639],
    [1.035, 1.43696539014953, -1.3062939044021775, -4.3172830994206],
    [1.04, 1.016716428487852, -1.2023925283942636, -2.6245332361968288],
    [1.045, 0.7118459640785035, -1.0476945198769672, -1.1980932034193983],
    [1.05, 0.4928314149440573, -0.8763285184393441, -0.1115470481435945],
    [1.055, 0.3371314687376441, -0.7091391584107543, 0.6367268559592886],
    [1.06, 0.2276751476161684, -0.5577412164045681, 1.0888083708316854],
    [1.065, 0.15164691542502262, -0.42753804703882015, 1.3042364306391638],
    [1.07, 0.09951591182400933, -0.31992993515280066, 1.345574533489264],
    [1.075, 0.06426546609472544, -0.23389593648049362, 1.2700681361963637],
    [1.08, 0.04078600407824282, -0.16709743494487037, 1.1255000243969369],
    [1.085, 0.02540045090785916, -0.11662208698123988, 0.9488171185297704],
    [1.09, 0.01549637037179919, -0.07946223926959547, 0.7664759590446163],
    [1.095, 0.0092434755578598, -0.05280158460602052, 0.5957496866809259],
    [1.1, 0.005378889352427245, -0.034167139232943025, 0.4464699552282433],
    [1.105, 0.003045710965555195, -0.021490040433194826, 0.3228542737641919],
    [1.11, 0.0016731298319268575, -0.013107701786084986, 0.2252025250574895],
    [1.115, 0.000888586294372476, -0.007731112773778292, 0.15134416789629712],
    [1.12, 0.0004543670681289905, -0.004394171130433986, 0.0977869754445853],
    [1.125, 0.00022259347419553913, -0.0023965798781892516, 0.0605650715419175],
    [1.13, 0.00010385664845367443, -0.0012477578697770197, 0.035813535058690414],
    [1.135, 4.5815848462892536e-05, -0.0006161713648415465, 0.020113155968237848],
    [1.14, 1.8938298552138863e-05, -0.00028629581815541375, 0.010655534925863032],
    [1.145, 7.252211652737368e-06, -0.00012389146713967617, 0.005278487151528375],
    [1.15, 2.5354190707013363e-06, -4.927855182570839e-05, 0.0024169676085836166],
    [1.155, 7.938001425061345e-07, -1.7705402993813688e-05, 0.0010073366110902255],
    [1.16, 2.1683136668556575e-07, -5.612103473849416e-06, 0.00037418739406709314],
    [1.165, 4.981889783150285e-08, -1.5181408547627588e-06, 0.00012026458908065474],
    [1.17, 9.12551712074143e-09, -3.338454847373115e-07, 3.201768551177715e-05],
    [1.175, 1.2264119092599357e-09, -5.534280896805492e-08, 6.598192209994692e-06],
    [1.18, 1.0521877216393041e-10, -6.094589672329761e-09, 9.394623426324627e-07],
    [1.185, 4.439443031526328e-12, -3.517398962980425e-10, 7.466719928115374e-08],
    [1.19, 5.1283808470345686e-14, -6.247097708552069e-12, 2.0517797996080186e-09],
    [1.195, 2.50265021447875e-17, -6.244158764787523e-15, 4.2254006848408625e-12],
    [1.2, 0.0, 0.0, 0.0]
  ];
  const ink = '#304962';
  const display = v => Number(v.toPrecision(4)).toString().replaceAll('-', '−');

  function draw(name, props, label) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
    if (label) node.textContent = label;
    plot.appendChild(node);
  }

  function render() {
    const i = Number(slider.value), x = data[i][0].toFixed(3);
    const start = Number(slider.min), end = Number(slider.max);
    const fixed = mode.value === 'pressure';
    const zoom = start === 8 && !fixed;
    const w = Math.max(210, Math.round(plot.clientWidth)), h = w < 400 ? 212 : 236;
    const X = j => 37 + (w - 60) * (j - start) / (end - start);
    const lo = zoom ? -3 : -10, hi = zoom ? 2 : 36;
    const Y = v => 12 + (h - 64) * (hi - v) / (hi - lo);
    const line = (x1,y1,x2,y2,stroke,width=1) =>
      draw('line', {x1,y1,x2,y2,stroke,'stroke-width':width});
    const text = (x,y,label,anchor='middle') => draw('text',
      {x,y,fill:ink,'font-family':'system-ui, sans-serif','font-size':12,'text-anchor':anchor},label);
    get('x').value = x;
    slider.setAttribute('aria-valuetext', x);
    plot.setAttribute('viewBox','0 0 ' + w + ' ' + h);
    plot.setAttribute('aria-label', fixed ? 'The pressure differences are zero everywhere' :
      'Energy-weighted fourth moment differences from squared lapse ' + data[start][0] + ' to ' + data[end][0]);
    plot.replaceChildren();
    for (const v of zoom ? [-3,-2,-1,0,1,2] : [-8,0,8,16,24,32]) {
      line(X(start),Y(v),X(end),Y(v),v ? '#dbe3eb' : '#617186');
      text(28,Y(v)+4,display(v),'end');
    }
    const count = w < 360 ? 2 : 4;
    for (let k=0; k<=count; k++) {
      const j = start + k*(end-start)/count;
      text(X(j),h-30,data[j][0].toFixed(2));
    }
    text(w/2,h-7,'Squared lapse x');
    line(X(i),11,X(i),h-51,ink);
    for (const [k,name,color] of [[1,'A','#00695e'],[2,'B','#734697'],[3,'C','#ae341b']]) {
      const value = fixed ? 0 : data[i][k];
      get(name).textContent = display(value);
      if (fixed && k!==3) continue;
      const stroke = fixed ? ink : color;
      const points = data.slice(start,end+1).map((row,j) =>
        X(j+start)+','+Y(fixed ? 0 : row[k])).join(' ');
      draw('polyline',{points,fill:'none',stroke,'stroke-width':2.5});
      const a=X(i), b=Y(value);
      if (k===1) draw('rect',{x:a-4,y:b-4,width:8,height:8,fill:stroke});
      if (k===2) draw('polygon',{points:[a+','+(b-5),(a-5)+','+(b+4),(a+5)+','+(b+4)].join(' '),fill:stroke});
      if (k===3) draw('circle',{cx:a,cy:b,r:4.5,fill:stroke});
    }
    get('note').textContent = fixed ?
      'All pressure differences vanish. Radial and tangential pressures match between clouds, and mixed stress is zero in each.' :
      i===40 ? 'All three differences vanish here and farther out. Both clouds still contain matter beyond this point.' :
      (i===0 ? 'This is the limit at the center. ' : '') +
      'The tangential fourth moment is ' + (data[i][3]>0 ? 'larger' : 'smaller') +
      ' in the angular-momentum-dependent population. ' +
      (zoom ? 'This view enlarges the second reversal. Move back one step from 1.055 to see the sign change.' :
      'Neighboring samples are joined by straight lines. The signs describe differences between clouds.');
  }

  function select(start,end,index) {
    mode.value = 'moments';
    slider.min = start;
    slider.max = end;
    slider.value = index;
    render();
  }
  slider.addEventListener('input',render);
  mode.addEventListener('change',render);
  get('first').addEventListener('click',()=>select(0,8,2));
  get('second').addEventListener('click',()=>select(8,24,11));
  get('full').addEventListener('click',()=>select(0,40,4));
  lab.hidden = false;
  render();
  new ResizeObserver(render).observe(lab);
})();
