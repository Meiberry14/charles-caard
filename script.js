const preloader = document.getElementById("preloader");
const progressFill = document.getElementById("progress-fill");
const loaderPercent = document.getElementById("loader-percent");
const loaderPhrase = document.getElementById("loader-phrase");
const skipLoaderBtn = document.getElementById("skip-loader");

const phrases = [
    "Abriendo archivo...",
    "Cargando retratos...",
    "Afilando bordes...",
    "Listo para leer..."
];

let progress = 0;
let loaded = false;

function renderProgress(v) {
    const val = Math.min(100, Math.round(v));
    progressFill.style.width = `${val}%`;
    loaderPercent.textContent = `${val}%`;
    loaderPhrase.textContent = phrases[Math.min(phrases.length - 1, Math.floor((val / 100) * phrases.length))];
}

function closePreloader() {
    if (!preloader || preloader.classList.contains("is-done")) return;
    renderProgress(100);
    setTimeout(() => preloader.classList.add("is-done"), 200);
}

const timer = setInterval(() => {
    const target = loaded ? 100 : 88;
    progress += (target - progress) * 0.2 + 1.4;
    renderProgress(progress);
    if (progress >= 99 && loaded) {
        clearInterval(timer);
        closePreloader();
    }
}, 55);

window.addEventListener("load", () => { loaded = true; });
skipLoaderBtn?.addEventListener("click", () => { clearInterval(timer); closePreloader(); });

const scrollBar = document.getElementById("scroll-bar");
window.addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    scrollBar.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
}, { passive: true });

const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

const canvas = document.getElementById("ember-canvas");
const ctx = canvas.getContext("2d");
let pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
let lanes = [];

function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener("resize", resize);

window.addEventListener("pointermove", (e) => {
    pointer.tx = e.clientX / Math.max(1, window.innerWidth);
    pointer.ty = e.clientY / Math.max(1, window.innerHeight);
}, { passive: true });

for (let i = 0; i < 9; i++) {
    lanes.push({
        offset: i / 9,
        speed: 0.00045 + (i % 3) * 0.00014,
        hueType: i % 3
    });
}

let t = 0;

function drawChevalierField() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    t += 0.012;

    ctx.clearRect(0, 0, w, h);

    const px = (pointer.x - 0.5) * 42;
    const py = (pointer.y - 0.5) * 28;

    ctx.save();
    ctx.translate(px, py);

    for (const lane of lanes) {
        lane.offset = (lane.offset + lane.speed) % 1;
        const xBase = lane.offset * (w + 360) - 180;
        const grad = ctx.createLinearGradient(xBase, 0, xBase + 260, h);
        if (lane.hueType === 0) {
            grad.addColorStop(0, "rgba(56, 189, 248, 0)");
            grad.addColorStop(0.5, "rgba(56, 189, 248, 0.14)");
            grad.addColorStop(1, "rgba(56, 189, 248, 0)");
        } else if (lane.hueType === 1) {
            grad.addColorStop(0, "rgba(225, 29, 72, 0)");
            grad.addColorStop(0.5, "rgba(225, 29, 72, 0.15)");
            grad.addColorStop(1, "rgba(225, 29, 72, 0)");
        } else {
            grad.addColorStop(0, "rgba(253, 230, 138, 0)");
            grad.addColorStop(0.5, "rgba(253, 230, 138, 0.08)");
            grad.addColorStop(1, "rgba(253, 230, 138, 0)");
        }

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xBase, -40);
        ctx.lineTo(xBase - h * 0.28, h + 40);
        ctx.stroke();
    }

    const cx = w * 0.5 + (pointer.x - 0.5) * 90;
    const cy = h * 0.36 + (pointer.y - 0.5) * 60;
    const maxR = Math.hypot(w, h) * 0.55;

    for (let i = 0; i < 4; i++) {
        const phase = ((t * 0.16 + i * 0.25) % 1);
        const r = phase * maxR;
        const alpha = (1 - phase) * 0.16;
        ctx.strokeStyle = i % 2 === 0
            ? `rgba(56, 189, 248, ${alpha})`
            : `rgba(225, 29, 72, ${alpha * 0.92})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.strokeStyle = "rgba(253, 230, 138, 0.11)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy);
    ctx.lineTo(cx + 26, cy);
    ctx.moveTo(cx, cy - 26);
    ctx.lineTo(cx, cy + 26);
    ctx.stroke();

    ctx.restore();
    requestAnimationFrame(drawChevalierField);
}
drawChevalierField();

const popover = document.getElementById("preview-popover");
const previewImg = document.getElementById("preview-img");
const previewText = document.getElementById("preview-text");

function clearPopoverStats() {
    const statsBox = popover?.querySelector(".preview-stats");
    if (!statsBox) return;
    statsBox.replaceChildren();
    statsBox.hidden = true;
}

document.querySelectorAll(".hover-preview, .song-title[data-tip]").forEach((el) => {
    const showPopover = () => {
        const imgUrl = el.dataset.img || "";
        const tip = el.dataset.tip || "";
        const isGame = Boolean(el.closest("#juegos"));
        const isMedia = Boolean(el.closest("#series, #peliculas"));
        const hours = isGame ? (el.dataset.hours || "") : "";
        const achievements = isGame ? (el.dataset.achievements || "") : "";
        const status = isMedia ? (el.dataset.status || "") : "";
        const hasImg = Boolean(imgUrl && !imgUrl.startsWith("URL_"));

        clearPopoverStats();

        if (!tip && !hours && !achievements && !status && !hasImg) {
            popover.classList.remove("is-open");
            return;
        }

        previewText.textContent = tip;
        previewText.style.display = tip ? "block" : "none";

        if (hasImg) {
            previewImg.src = imgUrl;
            previewImg.style.display = "block";
            popover.classList.remove("is-text-only");
        } else {
            previewImg.removeAttribute("src");
            previewImg.style.display = "none";
            popover.classList.add("is-text-only");
        }

        if (hours || achievements || status) {
            let statsBox = popover.querySelector(".preview-stats");
            if (!statsBox) {
                statsBox = document.createElement("div");
                statsBox.className = "preview-stats";
                popover.appendChild(statsBox);
            }
            if (status) {
                const s = document.createElement("span");
                s.className = "preview-stat is-status";
                s.textContent = status;
                statsBox.appendChild(s);
            }
            if (hours) {
                const h = document.createElement("span");
                h.className = "preview-stat";
                h.textContent = hours;
                statsBox.appendChild(h);
            }
            if (achievements) {
                const a = document.createElement("span");
                a.className = "preview-stat";
                a.textContent = `${achievements} logros`;
                statsBox.appendChild(a);
            }
            statsBox.hidden = false;
        }

        const rect = el.getBoundingClientRect();
        const halfW = hasImg ? 115 : 135;
        const x = Math.min(window.innerWidth - halfW, Math.max(halfW, rect.left + rect.width / 2));
        const y = Math.max(hasImg ? 140 : 48, rect.top);
        popover.style.left = `${x}px`;
        popover.style.top = `${y}px`;
        popover.classList.add("is-open");
    };

    const hidePopover = () => {
        popover.classList.remove("is-open");
        clearPopoverStats();
    };

    el.addEventListener("mouseenter", showPopover);
    el.addEventListener("mouseleave", hidePopover);
    el.addEventListener("focus", showPopover);
    el.addEventListener("blur", hidePopover);
});

function formatTime(sec) {
    if (!Number.isFinite(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
}

let activeRow = null;
let activeAudio = null;

function setToggleIcon(row, isPlaying) {
    const useEl = row.querySelector('[data-act="toggle"] use');
    if (useEl) useEl.setAttribute("href", isPlaying ? "#ic-pause" : "#ic-play");
}

function stopCurrent() {
    if (activeAudio) {
        activeAudio.pause();
    }
    if (activeRow) {
        activeRow.classList.remove("is-playing");
        setToggleIcon(activeRow, false);
    }
}

document.querySelectorAll(".player-row").forEach((row) => {
    const src = row.dataset.audio;
    const seek = row.querySelector(".p-seek");
    const timeEl = row.querySelector(".p-time");
    const toggleBtn = row.querySelector('[data-act="toggle"]');
    const backBtn = row.querySelector('[data-act="back"]');
    const fwdBtn = row.querySelector('[data-act="fwd"]');
    const audio = new Audio(src);
    audio.preload = "none";
    audio.volume = 0.55;

    audio.addEventListener("timeupdate", () => {
        if (!audio.duration) return;
        seek.value = (audio.currentTime / audio.duration) * 100;
        timeEl.textContent = formatTime(audio.currentTime);
    });

    audio.addEventListener("ended", () => {
        row.classList.remove("is-playing");
        setToggleIcon(row, false);
        seek.value = 0;
        timeEl.textContent = "0:00";
    });

    toggleBtn?.addEventListener("click", () => {
        if (activeRow === row && !audio.paused) {
            audio.pause();
            row.classList.remove("is-playing");
            setToggleIcon(row, false);
            return;
        }
        if (activeAudio && activeAudio !== audio) {
            stopCurrent();
        }
        activeRow = row;
        activeAudio = audio;
        row.classList.add("is-playing");
        setToggleIcon(row, true);
        audio.play().catch(() => {
            row.classList.remove("is-playing");
            setToggleIcon(row, false);
        });
    });

    backBtn?.addEventListener("click", () => {
        audio.currentTime = Math.max(0, audio.currentTime - 5);
    });

    fwdBtn?.addEventListener("click", () => {
        if (!Number.isFinite(audio.duration)) return;
        audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
    });

    seek?.addEventListener("input", () => {
        if (!audio.duration) return;
        audio.currentTime = (Number(seek.value) / 100) * audio.duration;
    });
});

const form = document.getElementById("anon-form");
const statusEl = document.getElementById("anon-status");
const anonTextarea = document.getElementById("anon-textarea");
const anonCounter = document.getElementById("anon-counter");

function syncAnonCounter() {
    if (!anonTextarea || !anonCounter) return;
    const max = anonTextarea.maxLength || 1000;
    anonCounter.textContent = `${anonTextarea.value.length} / ${max}`;
}

anonTextarea?.addEventListener("input", syncAnonCounter);
syncAnonCounter();

form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (statusEl) statusEl.textContent = "Enviando...";

    const endpoint = form.getAttribute("action") || "https://api.web3forms.com/submit";

    try {
        const fd = new FormData(form);
        const payload = Object.fromEntries(fd.entries());
        payload.botcheck = Boolean(fd.get("botcheck"));

        const res = await fetch(endpoint, {
            method: "POST",
            body: JSON.stringify(payload),
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json"
            }
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success === true) {
            form.reset();
            syncAnonCounter();
            if (statusEl) statusEl.textContent = "Enviado.";
        } else if (statusEl) {
            statusEl.textContent = data.message || "No se pudo enviar.";
        }
    } catch {
        if (statusEl) statusEl.textContent = "Error de red.";
    }
});
