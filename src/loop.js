// Calls frame(seconds) about `fps` times a second, only while the canvas is on screen.
export function runWhileVisible(canvas, fps, frame, longest = 0.1) {
  let visible = false, last = 0, id = 0;
  const tick = (now) => {
    id = requestAnimationFrame(tick);
    if (now - last < 1000 / fps - 2) return;
    const dt = Math.min((now - last) / 1000, longest);
    last = now;
    frame(dt);
  };
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === visible) return;
    visible = entry.isIntersecting;
    cancelAnimationFrame(id);
    if (visible) { last = performance.now(); id = requestAnimationFrame(tick); }
  }).observe(canvas);
}
