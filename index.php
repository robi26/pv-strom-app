<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#0f1419">
    <title>PV Export</title>
    <link rel="stylesheet" href="assets/style.css">
    <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22><text y=%2214%22 font-size=%2214%22>⚡</text></svg>">
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js" defer></script>
    <script src="https://cdn.jsdelivr.net/npm/chartjs-adapter-date-fns@3.0.0/dist/chartjs-adapter-date-fns.bundle.min.js" defer></script>
    <script src="assets/app.js" defer></script>
</head>
<body>
    <main>
        <header class="topbar">
            <h1>PV Export</h1>
            <span id="status" class="pill pill--idle">connecting…</span>
        </header>

        <section class="card card--gauge">
            <svg id="gauge" viewBox="0 0 320 220" role="img" aria-label="Current export in kilowatts">
                <defs>
                    <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%"  stop-color="#3ad0ff"/>
                        <stop offset="50%" stop-color="#4ade80"/>
                        <stop offset="100%" stop-color="#fbbf24"/>
                    </linearGradient>
                </defs>
                <path id="gaugeTrack" class="gauge-track"></path>
                <path id="gaugeValue" class="gauge-value" stroke="url(#gaugeGrad)"></path>
                <g id="gaugeTicks" class="gauge-ticks"></g>
                <line id="gaugeNeedle" class="gauge-needle" x1="160" y1="160" x2="160" y2="70"></line>
                <circle class="gauge-hub" cx="160" cy="160" r="8"></circle>
            </svg>
            <div class="readout">
                <div class="readout-value"><span id="kwValue">0.00</span><span class="unit">kW</span></div>
                <div class="readout-sub">exporting · <span id="updatedAt">no data yet</span></div>
            </div>
        </section>

        <section class="card card--chart">
            <div class="chart-head">
                <h2>Today</h2>
                <div class="chart-stats">
                    <span>peak <strong id="peakValue">—</strong></span>
                    <span>avg <strong id="avgValue">—</strong></span>
                </div>
            </div>
            <div class="chart-wrap">
                <canvas id="chart"></canvas>
            </div>
        </section>

        <footer>
            <span>Resets at midnight · data polled every 5 s</span>
        </footer>
    </main>
</body>
</html>
