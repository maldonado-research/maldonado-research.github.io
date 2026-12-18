// Selected columns from tails.csv. The 17 solutions work offline without interpolation.
(() => {
  const lab = document.querySelector('#budget-lab');
  if (!lab) return;
  // Tail width, support_lo, clock_lo
  const samples = [
    [0.02, 4221898.855619427, 1.007957427300255e+28],
    [0.04, 3114020.594379341, 9.485032586741243e+26],
    [0.06, 2815511.4953715154, 3.464684464390914e+26],
    [0.08, 2712622.2580853202, 2.2229944996032264e+26],
    [0.10, 2684379.9231243758, 1.8316658940329782e+26],
    [0.12, 2692142.98240541, 1.6765094588817113e+26],
    [0.14, 2720280.004315035, 1.613397439997096e+26],
    [0.16, 2761254.961624259, 1.5942432903498762e+26],
    [0.18, 2811077.816977909, 1.5994956470575714e+26],
    [0.20, 2867401.9698266704, 1.6197722084085675e+26],
    [0.24, 2994240.128779282, 1.688307343749895e+26],
    [0.30, 3209412.7925848523, 1.8327539687532545e+26],
    [0.40, 3613115.6974741016, 2.1402344448663882e+26],
    [0.50, 4059232.0505666584, 2.5094350102465433e+26],
    [0.75, 5325040.552104254, 3.6696886164823265e+26],
    [1.00, 6781176.36448551, 5.170481530491157e+26],
    [1.50, 10196508.56612325, 9.256428584135731e+26],
  ];
  const find = selector => lab.querySelector(selector);
  const width = find('#budget-tail');
  const previous = find('#budget-prev');
  const next = find('#budget-next');
  const label = i => samples[i][0].toFixed(2);
  samples.forEach((_, i) => width.add(new Option(label(i), label(i))));
  const metrics = ['support', 'clock'].map((name, i) => {
    const column = i + 1;
    const costs = samples.map(row => row[column]);
    const best = costs.indexOf(Math.min(...costs));
    const shortcut = find('#budget-best-' + name);
    shortcut.textContent = (i ? 'Clock' : 'Support') + ' minimum · ' + label(best);
    shortcut.addEventListener('click', () => show(best));
    const scale = find('#budget-' + name + ' .bg-scale');
    const output = find('#budget-' + name + ' .bg-factor');
    for (let j = 0; j <= 6; j++) {
      const tick = document.createElement('span');
      tick.textContent = (2 ** j) + '×';
      tick.style.left = (100 * j / 6) + '%';
      scale.append(tick);
    }
    return index => {
      const factor = costs[index] / costs[best];
      output.textContent = factor.toFixed(3) + '×';
      scale.style.setProperty('--mark', (100 * Math.log2(factor) / 6) + '%');
      shortcut.setAttribute('aria-pressed', String(index === best));
    };
  });

  function show(index) {
    width.selectedIndex = index;
    previous.disabled = index === 0;
    next.disabled = index === samples.length - 1;
    metrics.forEach(update => update(index));
  }

  previous.addEventListener('click', () => show(width.selectedIndex - 1));
  next.addEventListener('click', () => show(width.selectedIndex + 1));
  width.addEventListener('change', () => show(width.selectedIndex));
  show(samples.findIndex(row => row[0] === 0.16));
  lab.hidden = false;
})();
