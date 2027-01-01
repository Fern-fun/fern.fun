// Counts visits and clicks without cookies, ids or anything that recognises a person.
// Does nothing until VITE_COUNT_URL is set (see README.md).
const url = import.meta.env.VITE_COUNT_URL;
const OFF = "count-off";
const params = new URLSearchParams(location.search);

// The owner's switch: ?count=off keeps this browser out, ?count=on lets it in again.
const choice = params.get("count");
let off = false;
try {
  if (choice === "off") localStorage.setItem(OFF, "1");
  if (choice === "on") localStorage.removeItem(OFF);
  off = localStorage.getItem(OFF) === "1";
} catch { /* storage is blocked: count as usual */ }

if (url && !off && !navigator.globalPrivacyControl && navigator.doNotTrack !== "1" && !navigator.webdriver) start();

// Takes our own marks out of the address bar, so that they are not shared further.
if (["from", "via", "count"].some((name) => params.has(name))) {
  for (const name of ["from", "via", "count"]) params.delete(name);
  const rest = params.toString();
  history.replaceState(history.state, "", location.pathname + (rest ? `?${rest}` : "") + location.hash);
}

function start() {
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  const page = canonical ? new URL(canonical).pathname : "/404";
  let referrer = "";
  try { referrer = new URL(document.referrer).hostname; } catch { /* came without a referrer */ }
  const inside = params.has("via") || referrer === location.hostname;
  const how = performance.getEntriesByType("navigation")[0]?.type;
  const again = how === "reload" || how === "back_forward";
  // After a reload or a step back the mark is gone from the address: say so instead of calling it a direct visit.
  const source = params.get("from") ?? params.get("via") ?? params.get("utm_source") ?? ((!inside && referrer) || (inside || again ? "unknown" : "direct"));

  // text/plain keeps this a simple request, which the browser sends without asking the server first
  const send = (event, more) => navigator.sendBeacon(url, JSON.stringify({ project: "site", event, page, source, ...more }));

  if (!again) send("page", { entry: !inside });

  const clicked = (e) => {
    const link = e.target.closest?.("a");
    if (!link || e.button > 1) return;
    if (link.dataset.count) return void send(link.dataset.count);
    // The source travels along in the link to our next page, so nothing has to be stored.
    if (link.origin === location.origin && link.pathname !== location.pathname) {
      const next = new URL(link.href);
      next.searchParams.set("via", source);
      link.href = next;
    }
  };
  addEventListener("click", clicked, true);
  addEventListener("auxclick", clicked, true);
}
