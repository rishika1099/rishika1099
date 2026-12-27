// On her own computer only: keep localhost showing what was added on the live
// site's /edit rooms (see scripts/pull-live.mjs). The deployed site never runs it.

const EVERY = 5 * 60_000;

export async function register() {
  if (process.env.NODE_ENV === "development" && process.env.NEXT_RUNTIME === "nodejs") {
    const { spawn } = await import("node:child_process");
    // its own process, so a slow network never holds up a page
    const pull = () => spawn("node", ["scripts/pull-live.mjs", "--quiet"], { stdio: "inherit" }).on("error", () => {});
    pull();
    setInterval(pull, EVERY).unref();
  }
}
