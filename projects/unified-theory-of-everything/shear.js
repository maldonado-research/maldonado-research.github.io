(() => {
  const get = (id) => document.getElementById('orb-' + id);
  const lab = document.getElementById('orbit-lab');
  const plot = get('plot'), mass = get('mass'), time = get('time');
  const sea = '#00695c', iris = '#654094', ink = '#344d62';
  const signed = v => Number(v.toPrecision(4)).toString().replaceAll('-', '−');
  const data = [[1, 8, 193.9868586873445, 50.01023864147035], [1, 16, 78.08495997435821, 8.119212423935885], [1, 32, 32.34881814212498, 1.086142887316844], [1, 64, 14.15225226377977, 0.1348515080875817], [1, 128, 6.3244441063573635, 0.01599969227850432], [1, 256, 2.752504198912347, 0.0017849422065361869], [1, 512, 1.095250226693121, 0.0001778625059753706], [1, 1024, 0.36222564410578423, 1.430093294418213e-05], [1, 2048, 0.08693852810572238, 7.645180370311026e-07], [1, 4096, 0.013369730102813959, 1.394371678929141e-08], [1, 8192, 0.001350167290191813, -1.816124403596299e-09], [4, 8, 539.3833672667882, 204.9914594291412], [4, 16, 272.3223497689635, 47.30178253151526], [4, 32, 125.3226198757182, 7.53314548410087], [4, 64, 56.56002704067405, 1.0003252251914179], [4, 128, 25.47315730811058, 0.12397632153027831], [4, 256, 11.10235071508745, 0.01475592674993418], [4, 512, 4.414368719745141, 0.001676635096841785], [4, 1024, 1.4564909334730949, 0.0001800881580434653], [4, 2048, 0.3481054226519787, 1.876602932830533e-05], [4, 4096, 0.053235382063376475, 2.057724643450855e-06], [4, 8192, 0.005352066487661704, 2.456361482563313e-07], [7, 8, 785.39721052601, 364.37437700974766], [7, 16, 432.30280516650475, 100.1045645677924], [7, 32, 213.3542920026562, 18.102738989297972], [7, 64, 98.93739356335135, 2.5359866845038153], [7, 128, 44.890773335980995, 0.32202455607935937], [7, 256, 19.59284009241127, 0.03925944222257969], [7, 512, 7.784158989942758, 0.004639835442109671], [7, 1024, 2.562204217921675, 0.0005323828177065358], [7, 2048, 0.609776449231423, 6.060332570546333e-05], [7, 4096, 0.09273068981276476, 7.138199299751322e-06], [7, 8192, 0.00928105791968668, 8.765969237749917e-07]];
  const svg = (name, props, label) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(props)) element.setAttribute(key, value);
    if (label) element.textContent = label;
    plot.appendChild(element);
  };

  function render() {
    const rows = data.filter(row => row[0] === Number(mass.value));
    const i = Number(time.value);
    const [,s,r,t] = rows[i];
    get('s').value = s.toLocaleString('en-US');
    time.setAttribute('aria-valuetext', String(s));
    get('R').textContent = signed(r);
    get('T').textContent = signed(t);
    get('caption').textContent = t < 0
      ? 'The transmitted difference has reversed sign. Move the slider back one step to compare. Both differences here are very small.'
      : 'The reflected difference is ' + Number((r/t).toPrecision(3)).toLocaleString('en-US') +
        ' times as large as the transmitted difference.';
    const w = Math.max(220, Math.round(plot.clientWidth)), h = w < 450 ? 222 : 250;
    plot.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    plot.replaceChildren();
    const X = j => 48 + j / 10 * (w-69);
    const Y = v => 15 + (3 - Math.log10(Math.abs(v))) / 12 * (h-50);
    const line = (x1,y1,x2,y2,stroke) => svg('line',{x1,y1,x2,y2,stroke});
    const label = (x,y,value,anchor='middle') => svg('text',
      {x,y,fill:ink,'font-family':'system-ui, sans-serif','font-size':12,'text-anchor':anchor},value);
    for (const [power,text] of [[3,'1,000'],[0,'1'],[-3,'0.001'],[-6,'10⁻⁶'],[-9,'10⁻⁹']]) {
      const y = Y(10**power);
      line(X(0),y,X(10),y,'#d8e2e7');
      label(40,y+4,text,'end');
    }
    rows.forEach((row,j) => {
      if (j % (w < 360 ? 5 : 2) === 0) label(X(j), h-12, String(row[1]));
    });
    line(X(i),8,X(i),h-29,ink);
    [2,3].forEach((col,series) => {
      const color = series ? iris : sea;
      const points = rows.map((row,j) => X(j)+','+Y(row[col])).join(' ');
      svg('polyline',{points,fill:'none',stroke:color,'stroke-width':2});
      rows.forEach((row,j) => {
        const x=X(j),y=Y(row[col]),size=j===i ? 5 : 3;
        const style={fill:j===i ? 'white' : color,stroke:color,'stroke-width':2};
        if (series) svg('rect',{...style,x:x-size,y:y-size,width:2*size,height:2*size,
          transform:'rotate(45 '+x+' '+y+')'});
        else svg('circle',{...style,cx:x,cy:y,r:size});
      });
    });
  }
  mass.addEventListener('change',render);
  time.addEventListener('input',render);
  get('try').addEventListener('click',() => {
    mass.value='1';
    time.value='10';
    render();
    time.focus({preventScroll:true});
  });
  lab.hidden=false;
  render();
  if (window.ResizeObserver) new ResizeObserver(render).observe(lab);
})();
