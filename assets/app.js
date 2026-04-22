(function () {
    const GAUGE_MAX = 12000;
    const CENTER = { x: 160, y: 160 };
    const RADIUS = 110;
    const START_ANGLE = 210;
    const END_ANGLE = -30;
    const SWEEP = 240;
    const ARC_LEN = 2 * Math.PI * RADIUS * (SWEEP / 360);
    const SVG_NS = 'http://www.w3.org/2000/svg';

    function polar(angleDeg, r) {
        const rad = (angleDeg * Math.PI) / 180;
        return { x: CENTER.x + r * Math.cos(rad), y: CENTER.y - r * Math.sin(rad) };
    }

    function arcPath(r) {
        const s = polar(START_ANGLE, r);
        const e = polar(END_ANGLE, r);
        return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 1 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
    }

    function initGauge() {
        const d = arcPath(RADIUS);
        const track = document.getElementById('gaugeTrack');
        const value = document.getElementById('gaugeValue');
        track.setAttribute('d', d);
        value.setAttribute('d', d);
        value.setAttribute('stroke-dasharray', `${ARC_LEN} ${ARC_LEN}`);
        value.setAttribute('stroke-dashoffset', ARC_LEN);

        const ticks = document.getElementById('gaugeTicks');
        const steps = [0, 3, 6, 9, 12];
        steps.forEach((kw) => {
            const frac = kw / 12;
            const angle = START_ANGLE - SWEEP * frac;
            const inner = polar(angle, RADIUS - 16);
            const outer = polar(angle, RADIUS - 2);
            const labelPt = polar(angle, RADIUS - 32);

            const line = document.createElementNS(SVG_NS, 'line');
            line.setAttribute('x1', inner.x.toFixed(2));
            line.setAttribute('y1', inner.y.toFixed(2));
            line.setAttribute('x2', outer.x.toFixed(2));
            line.setAttribute('y2', outer.y.toFixed(2));
            ticks.appendChild(line);

            const label = document.createElementNS(SVG_NS, 'text');
            label.setAttribute('x', labelPt.x.toFixed(2));
            label.setAttribute('y', (labelPt.y + 4).toFixed(2));
            label.textContent = kw;
            ticks.appendChild(label);
        });
    }

    function setGauge(watts) {
        const clamped = Math.max(0, Math.min(GAUGE_MAX, watts));
        const frac = clamped / GAUGE_MAX;
        const value = document.getElementById('gaugeValue');
        value.setAttribute('stroke-dashoffset', (ARC_LEN * (1 - frac)).toFixed(2));
        const needle = document.getElementById('gaugeNeedle');
        const rot = -120 + 240 * frac;
        needle.setAttribute('transform', `rotate(${rot.toFixed(2)} ${CENTER.x} ${CENTER.y})`);
    }

    let chart = null;

    function startOfDay() {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d.getTime();
    }

    function endOfDay() {
        const d = new Date();
        d.setHours(24, 0, 0, 0);
        return d.getTime();
    }

    function initChart() {
        const canvas = document.getElementById('chart');
        const ctx = canvas.getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 0, 260);
        gradient.addColorStop(0, 'rgba(74, 222, 128, 0.40)');
        gradient.addColorStop(1, 'rgba(74, 222, 128, 0)');

        chart = new Chart(ctx, {
            type: 'line',
            data: {
                datasets: [{
                    label: 'Export',
                    data: [],
                    borderColor: '#4ade80',
                    borderWidth: 2,
                    backgroundColor: gradient,
                    fill: true,
                    tension: 0.35,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    pointHoverBackgroundColor: '#4ade80',
                    pointHoverBorderColor: '#0b1016',
                    pointHoverBorderWidth: 2,
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#0b1016',
                        borderColor: '#1e2a38',
                        borderWidth: 1,
                        titleColor: '#e6edf3',
                        bodyColor: '#e6edf3',
                        padding: 10,
                        displayColors: false,
                        callbacks: {
                            title: (items) => new Date(items[0].parsed.x).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                            label: (item) => `${(item.parsed.y / 1000).toFixed(2)} kW`,
                        },
                    },
                },
                scales: {
                    x: {
                        type: 'time',
                        min: startOfDay(),
                        max: endOfDay(),
                        time: { unit: 'hour', displayFormats: { hour: 'HH:mm' }, tooltipFormat: 'HH:mm' },
                        grid: { color: 'rgba(255,255,255,0.04)' },
                        border: { color: 'rgba(255,255,255,0.08)' },
                        ticks: { color: '#8b9aad', maxTicksLimit: 7 },
                    },
                    y: {
                        min: 0,
                        suggestedMax: GAUGE_MAX,
                        grid: { color: 'rgba(255,255,255,0.04)' },
                        border: { color: 'rgba(255,255,255,0.08)' },
                        ticks: {
                            color: '#8b9aad',
                            callback: (v) => `${v / 1000} kW`,
                        },
                    },
                },
            },
        });
    }

    function updateChart(history) {
        if (!chart) return;
        chart.data.datasets[0].data = history.map((p) => ({ x: new Date(p.t).getTime(), y: p.w }));
        chart.options.scales.x.min = startOfDay();
        chart.options.scales.x.max = endOfDay();
        chart.update('none');
    }

    function updateStats(history) {
        const peakEl = document.getElementById('peakValue');
        const avgEl = document.getElementById('avgValue');
        if (!history.length) {
            peakEl.textContent = '—';
            avgEl.textContent = '—';
            return;
        }
        let peak = 0;
        let sum = 0;
        for (const p of history) {
            if (p.w > peak) peak = p.w;
            sum += p.w;
        }
        peakEl.textContent = `${(peak / 1000).toFixed(2)} kW`;
        avgEl.textContent = `${(sum / history.length / 1000).toFixed(2)} kW`;
    }

    function setStatus(kind, text) {
        const el = document.getElementById('status');
        el.className = `pill pill--${kind}`;
        el.textContent = text;
    }

    function relativeTime(iso) {
        if (!iso) return 'no data yet';
        const diff = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
        if (diff < 5) return 'updated just now';
        if (diff < 60) return `updated ${Math.floor(diff)} s ago`;
        if (diff < 3600) return `updated ${Math.floor(diff / 60)} min ago`;
        return `updated ${Math.floor(diff / 3600)} h ago`;
    }

    let lastUpdatedIso = null;

    async function tick() {
        try {
            const resp = await fetch('data.php', { cache: 'no-store' });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const data = await resp.json();
            const watts = Number(data.current) || 0;
            setGauge(watts);
            document.getElementById('kwValue').textContent = (watts / 1000).toFixed(2);
            lastUpdatedIso = data.updated_at;
            document.getElementById('updatedAt').textContent = relativeTime(lastUpdatedIso);
            updateChart(Array.isArray(data.history) ? data.history : []);
            updateStats(Array.isArray(data.history) ? data.history : []);
            setStatus('ok', 'live');
        } catch (err) {
            setStatus('error', 'offline');
        }
    }

    function refreshRelative() {
        document.getElementById('updatedAt').textContent = relativeTime(lastUpdatedIso);
    }

    function start() {
        initGauge();
        initChart();
        tick();
        setInterval(tick, 5000);
        setInterval(refreshRelative, 1000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
