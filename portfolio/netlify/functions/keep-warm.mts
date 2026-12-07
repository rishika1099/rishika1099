// Keeps the site's server awake. With only a few visitors a day it was usually
// asleep, and whoever arrived first waited 3 to 5 seconds for it to start (2.3
// of them before Next.js even began). Pages are now cached, but the APIs a
// page calls after loading (the project map, the rewritten blurbs, search,
// Pebble) and the first visit after a deploy still met a cold server.
//
// Every five minutes, which is inside the window a warm instance is kept for.
const keepWarm = async () => {
  const site = process.env.URL;
  if (!site) return;
  try {
    await fetch(`${site}/api/ping`, { signal: AbortSignal.timeout(15000) });
  } catch {
    // a missed ping only means the next visitor may wait, as before
  }
};

export default keepWarm;

export const config = { schedule: "*/5 * * * *" };
