import React, { useEffect, useState, useRef } from "react";

// Million Microtransactions Clock
// Single-file React component. Tailwind CSS classes are used for styling.
// This is a DEMO / SIMULATION — it does NOT process real payments.
// If you integrate real payments, use a proper payment provider (Stripe, PayPal, etc.)
// and comply with legal/regulatory requirements.

export default function MillionMicroTxClock() {
  const MILLION = 1_000_000;
  const PRICE_PER_MICRO = 0.0001; // example price in EUR (simulation)

  const [time, setTime] = useState(new Date());
  const [purchased, setPurchased] = useState(0);
  const [isBuying, setIsBuying] = useState(false);
  const [batchSize, setBatchSize] = useState(1);
  const [logs, setLogs] = useState([]);
  const logsRef = useRef([]);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Add log helper
  function pushLog(text) {
    logsRef.current = [text, ...logsRef.current].slice(0, 200);
    setLogs(logsRef.current);
  }

  // Fake payment call: replace with real payment gateway calls as needed.
  // We intentionally simulate latency and possible transient errors.
  function fakePayment(microIndex) {
    return new Promise((resolve, reject) => {
      const latency = 50 + Math.random() * 300; // 50-350ms
      setTimeout(() => {
        // Simulate a tiny error rate
        if (Math.random() < 0.002) {
          reject(new Error("Network/payment error"));
        } else {
          resolve({ ok: true, id: `tx_${Date.now()}_${microIndex}` });
        }
      }, latency);
    });
  }

  // Buy N microtransactions (simulated)
  async function buyBatch(n) {
    const toBuy = Math.min(n, MILLION - purchased);
    if (toBuy <= 0) return;
    setIsBuying(true);
    pushLog(`Starting purchase of ${toBuy} micro(s)...`);

    // We'll run a small concurrency pool to avoid starving the UI.
    const CONCURRENCY = 8;
    let inFlight = 0;
    let done = 0;
    let indexBase = purchased;

    return new Promise((resolveOuter) => {
      function next() {
        if (done >= toBuy) {
          setIsBuying(false);
          pushLog(`Finished batch: purchased ${toBuy} micro(s).`);
          resolveOuter();
          return;
        }
        while (inFlight < CONCURRENCY && indexBase < purchased + toBuy) {
          const idx = indexBase;
          indexBase++;
          inFlight++;
          fakePayment(idx)
            .then((res) => {
              done++;
              inFlight--;
              // commit one micro
              setPurchased((p) => p + 1);
              if (done % 100 === 0 || done === toBuy) {
                pushLog(`Committed ${done}/${toBuy} (total ${purchased + done})`);
              }
              next();
            })
            .catch((err) => {
              inFlight--;
              pushLog(`Error buying micro #${idx}: ${err.message}`);
              // retry logic: simple backoff
              setTimeout(() => {
                fakePayment(idx)
                  .then(() => {
                    done++;
                    setPurchased((p) => p + 1);
                    next();
                  })
                  .catch(() => {
                    // give up after second fail, still count as failed micro
                    done++;
                    pushLog(`Failed twice for micro #${idx}, skipping.`);
                    next();
                  });
              }, 300 + Math.random() * 500);
            });
        }
      }
      next();
    });
  }

  // Quick-buy helpers
  async function buyOne() {
    await buyBatch(1);
  }
  async function buyFast() {
    // buy as many as the user set in batchSize
    await buyBatch(batchSize);
  }
  async function buyUntilComplete() {
    // Buy the remainder in chunks so UI remains responsive
    const chunk = 5000; // reasonable chunk size for simulation
    while (purchased < MILLION) {
      // eslint-disable-next-line no-await-in-loop
      await buyBatch(Math.min(chunk, MILLION - purchased));
      // small pause to allow UI to update
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 100));
    }
  }

  const pct = Math.round((purchased / MILLION) * 10000) / 100;
  const totalCost = (purchased * PRICE_PER_MICRO).toFixed(4);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-4xl w-full bg-slate-800/60 backdrop-blur rounded-2xl p-6 shadow-2xl">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold">Million Microtransactions Clock</h1>
            <p className="text-sm text-slate-300">Clock + simulated microtransactions demo</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-mono">{time.toLocaleTimeString()}</div>
            <div className="text-sm text-slate-300">{time.toLocaleDateString()}</div>
          </div>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <section className="md:col-span-2 bg-slate-700/30 rounded-xl p-4">
            <h2 className="font-medium mb-2">Purchase panel</h2>
            <div className="flex flex-wrap gap-2 items-center mb-3">
              <button
                className="px-3 py-2 rounded-md bg-emerald-500 text-black font-semibold disabled:opacity-60"
                onClick={buyOne}
                disabled={isBuying || purchased >= MILLION}
              >
                Buy 1 micro
              </button>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={batchSize}
                  onChange={(e) => setBatchSize(Math.max(1, Number(e.target.value) || 1))}
                  className="w-28 px-2 py-1 rounded-md bg-slate-900 text-slate-100 border border-slate-700"
                />
                <button
                  className="px-3 py-2 rounded-md bg-yellow-400 text-black font-semibold disabled:opacity-60"
                  onClick={buyFast}
                  disabled={isBuying || purchased >= MILLION}
                >
                  Buy {batchSize}
                </button>

                <button
                  className="px-3 py-2 rounded-md bg-red-500 text-black font-semibold disabled:opacity-60"
                  onClick={buyUntilComplete}
                  disabled={isBuying || purchased >= MILLION}
                >
                  Buy to 1,000,000
                </button>
              </div>

              <div className="w-full mt-3">
                <div className="w-full bg-slate-600 rounded-full h-4 overflow-hidden">
                  <div
                    className="h-4 bg-gradient-to-r from-emerald-400 via-yellow-300 to-red-400"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-300 mt-1">
                  <span>{purchased.toLocaleString()} / {MILLION.toLocaleString()} micros</span>
                  <span>{pct}% • €{totalCost}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 text-sm text-slate-200">
              <strong>Note:</strong> This demo simulates microtransactions locally. It DOES NOT charge any real payment method. Integrate a proper payment gateway for real money.
            </div>
          </section>

          <aside className="bg-slate-700/30 rounded-xl p-4">
            <h3 className="font-medium mb-2">Stats</h3>
            <div className="text-sm text-slate-200 space-y-1">
              <div>Purchased: <strong>{purchased.toLocaleString()}</strong></div>
              <div>Goal: <strong>{MILLION.toLocaleString()}</strong></div>
              <div>Price per micro: <strong>€{PRICE_PER_MICRO}</strong></div>
              <div>Estimated revenue: <strong>€{(MILLION * PRICE_PER_MICRO).toFixed(2)}</strong> (if all sold)</div>
              <div>Buying: <strong>{isBuying ? 'Yes' : 'No'}</strong></div>
            </div>

            <div className="mt-4 text-xs text-slate-400">
              Architecture notes:
              <ul className="list-disc ml-4 mt-2">
                <li>This component simulates transactions instead of calling a real gateway.</li>
                <li>To support 1,000,000 real microtransactions you must use back-end batching, idempotency keys, server-side reconciliation, and comply with payment provider limits.</li>
              </ul>
            </div>
          </aside>
        </main>

        <section className="mt-6 bg-slate-700/20 rounded-xl p-4">
          <h3 className="font-medium mb-2">Activity log (most recent)</h3>
          <div className="h-48 overflow-auto bg-slate-900/30 rounded p-2 text-xs">
            {logs.length === 0 ? (
              <div className="text-slate-400">No activity yet.</div>
            ) : (
              logs.map((l, i) => (
                <div key={i} className="py-1 border-b border-slate-800/60">{l}</div>
              ))
            )}
          </div>
        </section>

        <footer className="mt-4 text-xs text-slate-500">
          Built for demo purposes. Real money flows are intentionally disabled. Do not accept payments without PCI/ legal review.
        </footer>
      </div>
    </div>
  );
}
