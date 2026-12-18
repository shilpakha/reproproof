(async () => {
    const allowed = () => ["http://localhost:3000", "http://localhost:3123"].includes(location.origin) && location.pathname === "/store";
    if (!allowed())
        return;
    // The app can stream the fixture after document_idle.
    for (let i = 0; i < 50 && !document.querySelector('[data-fixture="cart-01"]'); i++) {
        await new Promise((resolve) => setTimeout(resolve, 80));
    }
    if (!allowed() || !document.querySelector('[data-fixture="cart-01"]'))
        return;
    const host = document.createElement("aside");
    document.documentElement.append(host);
    document.body.style.paddingBottom = "150px";
    const panel = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent =
        "section{position:fixed;bottom:0;left:0;right:0;z-index:9999;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;padding:14px;background:#191530;color:white;font:14px system-ui}button{background:#ede9fe;color:#381583;border:0;padding:9px 13px;border-radius:8px;cursor:pointer}button:disabled{opacity:.45}strong{color:#c4b5fd}";
    const bar = document.createElement("section");
    const label = document.createElement("strong");
    bar.append(label);
    panel.append(style, bar);
    let state = "Ready", start = 0, warning = "";
    const events = [];
    function button(name, fn) {
        const b = document.createElement("button");
        b.textContent = name;
        b.onclick = (e) => {
            if (e.isTrusted && allowed()) {
                fn();
                render();
            }
        };
        bar.append(b);
        return b;
    }
    const begin = button("Start recording", () => {
        events.length = 0;
        warning = "";
        start = performance.now();
        state = "Recording";
    });
    const pause = button("Pause", () => {
        state = state === "Paused" ? "Recording" : "Paused";
    });
    const stop = button("Stop", () => {
        state = "Stopped";
    });
    const download = button("Download timeline", () => {
        const data = {
            format: "rp-cart-1",
            browser: Number(navigator.userAgent.match(/Chrome\/(\d+)/)?.[1] || 0),
            events,
        };
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
        link.download = "checkout.rp.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    });
    function render() {
        label.textContent =
            "ReproProof · " + state + " · " + events.length + " steps " + warning;
        begin.disabled = state === "Recording" || state === "Paused";
        pause.disabled = stop.disabled = !begin.disabled;
        pause.textContent = state === "Paused" ? "Resume" : "Pause";
        download.disabled = state !== "Stopped" || !events.length;
    }
    render();
    function capture(event) {
        if (!allowed()) {
            host.remove();
            state = "Stopped";
            return;
        }
        if (!event.isTrusted || state !== "Recording")
            return;
        const el = event.target;
        if (!(el instanceof HTMLElement) || !el.closest('[data-fixture="cart-01"]'))
            return;
        let code = "";
        if (event.type === "click" &&
            el instanceof HTMLButtonElement &&
            ["add", "apply", "pay"].includes(el.dataset.record || ""))
            code = el.dataset.record;
        if (event.type === "change") {
            if (el instanceof HTMLInputElement &&
                el.type === "text" &&
                el.dataset.testid === "coupon" &&
                el.value === "SAVE10")
                code = "coupon";
            if (el instanceof HTMLInputElement &&
                el.type === "checkbox" &&
                el.dataset.testid === "gift" &&
                el.checked)
                code = "gift";
            if (el instanceof HTMLSelectElement &&
                el.dataset.testid === "delivery" &&
                ["standard", "express"].includes(el.value))
                code = el.value;
        }
        if (!code)
            return;
        const attr = el.dataset.record ? "data-record" : "data-testid";
        if (document.querySelectorAll("[" + attr + '="' + el.getAttribute(attr) + '"]').length !== 1) {
            warning = "Ambiguous control skipped";
            render();
            return;
        }
        record(code);
    }
    function record(code) {
        events.push({ code, ms: Math.round(performance.now() - start) });
        if (events.length === 200) {
            state = "Stopped";
            warning = "Step limit reached";
        }
        render();
    }
    for (const name of ["click", "change"])
        document.addEventListener(name, capture, true);
    window.addEventListener("hashchange", () => {
        if (state === "Recording" &&
            allowed() &&
            ["#cart", "#checkout"].includes(location.hash))
            record(location.hash.slice(1));
    });
    window.addEventListener("pagehide", () => {
        state = "Stopped";
        render();
    });
})();
