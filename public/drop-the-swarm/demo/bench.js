// ?bench runs battles of several sizes and leaves the times in window.benchResults. ?bench=1000 runs only that size.
// web/bench.mjs starts this in a hidden browser.
function numbers(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const at = share => +(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0).toFixed(2);
  return { median: at(0.5), p99: at(0.99), max: at(1) };
}

async function measure(stage, total, skipSeconds, watchSeconds) {
  const { game, renderer } = stage;
  const union = Math.floor(total / 3);
  game.StartTest(union, total - union, 1);
  stage.watch(false);
  const skipped = [];
  for (let i = 0; i < skipSeconds * 30; i++) {
    const begin = performance.now();
    game.Advance(1 / 30 + 1e-6); // A little more than one tick, so that rounding never skips it.
    skipped.push(performance.now() - begin);
    if (i % 60 === 59) await new Promise(done => setTimeout(done));
  }
  const fingerprint = game.Fingerprint();
  const samples = [];
  await new Promise(done => {
    stage.onFrame = sample => {
      samples.push(sample);
      if (samples.reduce((sum, s) => sum + s.interval, 0) > watchSeconds * 1000) { stage.onFrame = null; done(); }
    };
    stage.watch(true);
  });
  stage.watch(false);
  samples.splice(0, 3);
  // How long the graphics card needs: reading a pixel back waits until everything is drawn.
  const gl = renderer.gl, pixel = new Uint8Array(4), finished = [];
  for (let i = 0; i < 30; i++) {
    const begin = performance.now();
    stage.draw();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    finished.push(performance.now() - begin);
    await new Promise(done => setTimeout(done));
  }
  return {
    ships: total, left: game.ShipsLeft(0) + game.ShipsLeft(1), mostVisible: Math.max(...samples.map(s => s.visible)), frames: samples.length,
    canvas: `${renderer.canvas.width}x${renderer.canvas.height}`, fingerprint,
    tickSkipped: numbers(skipped), tickLive: numbers(samples.filter(s => s.ticks).map(s => s.tick / s.ticks)),
    prepare: numbers(samples.map(s => s.paint)), webglCalls: numbers(samples.map(s => s.submit)), frameWork: numbers(samples.map(s => s.all)),
    interval: numbers(samples.map(s => s.interval)), drawUntilFinished: numbers(finished),
  };
}

export async function runBench(stage, query, loadMs) {
  const sizes = query.get('bench') ? query.get('bench').split(',').map(Number) : [300, 1000, 3000];
  const results = window.benchResults = { loadMs: Math.round(loadMs), battles: [] };
  for (const size of sizes) results.battles.push(await measure(stage, size, +(query.get('skip') ?? 25), +(query.get('watch') ?? 5)));
  results.done = true;
  const stats = document.getElementById('stats');
  stats.hidden = false;
  stats.textContent = JSON.stringify(results, null, 1);
}
