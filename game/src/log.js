// VOIDCHART — the survey log and the ship's resource ledger. Every scan
// writes one dated line here; the HUD reads the ledger straight from it, so
// the numbers on screen are always the numbers the game is playing with.

export function createLedger() {
  // Fuel lives on the ship itself; the ledger holds only what scans earn.
  return { ore: 0, data: 0, credits: 0 };
}

export function createLog() {
  const entries = [];
  return {
    entries,
    // sol is the mission clock in days; kind is 'survey' | 'find' | 'warn' | 'info'.
    add(kind, text, sol) {
      entries.push({ sol, kind, text });
      if (entries.length > 40) entries.shift();
    },
    latest(n) {
      return entries.slice(-n);
    },
  };
}

// Mission clock: sol 1147.0 at launch, one sol per 60 seconds of flight.
export function solNow(elapsedSec) {
  return 1147 + elapsedSec / 60;
}

export function formatSol(sol) {
  return `SOL ${sol.toFixed(1)}`;
}
