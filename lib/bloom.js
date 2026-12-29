import Lenis from "lenis";
import messages from "./messages.json";

export function mountBloom() {
  let frameId = 0,
    disposed = false;
  const abort = new AbortController();
  function listen(el, type, callback, opts = {}) {
    el.addEventListener(type, callback, { ...opts, signal: abort.signal });
  }
  const previousResize = window.onresize;
  const $ = (s) => document.querySelector(s),
    canvas = $("#garden"),
    c = canvas.getContext("2d"),
    dust = $("#dust"),
    bg = dust.getContext("2d"),
    music = $("audio"),
    sound = $("#sound"),
    seed = $("#seed"),
    end = $("#end");
  const { sin, cos, PI, abs, min, max, pow } = Math,
    cl = (x) => max(0, min(1, x)),
    ease = (x) => 0.5 - 0.5 * cos(PI * cl(x)),
    lerp = (a, b, t) => a + (b - a) * t;
  let randomSeed = 67;
  function rand() {
    randomSeed = (randomSeed * 16807) % 2147483647;
    return randomSeed / 2147483647;
  }
  let w,
    h,
    d,
    mode = 0,
    start = 0,
    holding = false,
    down = 0,
    muted = false,
    turn = 0,
    tilt = 0,
    zoom = 1,
    pan = 0,
    last = 0;
  function resize() {
    w = innerWidth;
    h = innerHeight;
    d = min(devicePixelRatio, 2);
    for (let cn of [canvas, dust]) {
      cn.width = w * d;
      cn.height = h * d;
    }
  }
  resize();
  window.onresize = () => {
    resize();
    if (!reading) resetView();
    else {
      snapshot = false;
      dirty = true;
    }
  };
  music.volume = 0.72;
  let ctx,
    track,
    source,
    singing = false,
    stamp = 0;
  function label() {
    let on = !muted;
    sound.classList.toggle("on", singing && on);
    sound.lastChild.textContent = on ? "Sound on" : "Sound off";
    sound.setAttribute("aria-pressed", String(on));
  }
  function arm() {
    if (!window.AudioContext) return;
    try {
      if (!ctx) ctx = new AudioContext();
      if (ctx.state !== "running") ctx.resume().catch(() => {});
      if (!track)
        track = fetch(music.src)
          .then((r) => r.arrayBuffer())
          .then((b) => ctx.decodeAudioData(b))
          .catch(() => null);
    } catch {}
  }
  function stopSong() {
    stamp++;
    singing = false;
    if (source) {
      source.stop();
      source.disconnect();
      source = null;
    }
    music.pause();
    music.currentTime = 0;
    label();
  }
  async function beginSong() {
    if (singing || !mode) return;
    singing = true;
    let token = stamp;
    if (muted) return;
    let buf = await track;
    if (token !== stamp || !mode || muted) return;
    if (buf && ctx.state === "running") {
      source = ctx.createBufferSource();
      source.buffer = buf;
      source.loop = true;
      let gain = ctx.createGain();
      gain.gain.value = 0.72;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } else {
      try {
        await music.play();
      } catch {
        muted = true;
      }
    }
    label();
  }
  sound.onclick = () => {
    arm();
    if (!muted) {
      muted = true;
      stopSong();
    } else {
      muted = false;
      if (mode) {
        singing = false;
        beginSong();
      }
    }
    label();
  };
  label();
  $("#scroll").onclick = () => {
    arm();
    smooth.scrollTo($("#thoughts"), { duration: 1.15 });
  };
  let holdTimer;
  function press() {
    if (holding || mode) return;
    holding = true;
    down = performance.now();
    arm();
    prepareRose();
    holdTimer = setTimeout(reveal, 2050);
  }
  function release() {
    holding = false;
    clearTimeout(holdTimer);
    $("#ring").style.strokeDashoffset = 314;
    $("#hint").textContent = "Press and hold";
  }
  seed.onpointerdown = (e) => {
    e.preventDefault();
    seed.setPointerCapture(e.pointerId);
    press();
  };
  seed.oncontextmenu = (e) => e.preventDefault();
  seed.onpointerup = seed.onpointercancel = seed.onlostpointercapture = release;
  seed.onkeydown = (e) => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      press();
    }
  };
  seed.onkeyup = seed.onblur = release;
  function reveal() {
    started3D = false;
    rosePoints = null;
    release();
    readBtn.hidden = true;
    stopSong();
    resetControls();
    mode = 1;
    beginSong();
    document.body.className = "play";
    $("main").hidden = $("#logo").hidden = true;
    $("#back").hidden = false;
    switchPage(true);
    $("#gift").hidden = false;
    $("#gift").animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.72 }, { opacity: 0 }],
      { duration: 2000, fill: "forwards" },
    );
    start = performance.now() + 2000;
    turn = tilt = pan = 0;
    zoom = 1;
    end.hidden = true;
    canvas.hidden = false;
  }
  $("#back").onclick = () => {
    if (reading) {
      closeReader();
      return;
    }
    if (frozen !== null) {
      fit();
      return;
    }
    stopSong();
    resetControls();
    readBtn.hidden = true;
    mode = 0;
    document.body.className = "";
    $("main").hidden = $("#logo").hidden = false;
    $("#gift").hidden = $("#back").hidden = end.hidden = canvas.hidden = true;
    switchPage(false);
  };
  $("#replay").onclick = () => {
    arm();
    reveal();
  };
  const pointers = new Map();
  let distance = () => {
    let [a, b] = [...pointers.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  const reader = $("#reader"),
    rows = $("#rows"),
    choose = $("#choose"),
    readBtn = $("#readBtn");
  let reading = false,
    pausedAt = 0,
    clickPoint = null;
  function resetControls() {
    resetView();
    lens.hidden = $("#guide").hidden = true;
    pointers.clear();
    clickPoint = null;
    metrics.hidden = phases.hidden = true;
  }
  const spacer = () => rows.appendChild(document.createElement("div"));
  const first = spacer();
  const items = messages.map(([name, words], i) => {
    let item = document.createElement("article"),
      lang = document.createElement("small"),
      phrase = document.createElement("span");
    lang.textContent = name;
    phrase.dir = "auto";
    phrase.textContent = words;
    item.append(lang, phrase);
    rows.append(item);
    item.onclick = () => go(i, true);
    choose.add(new Option(name, i));
    return item;
  });
  const tail = spacer();
  let idx = -1;
  function highlight() {
    let rowHeight = parseFloat(getComputedStyle(items[0]).height);
    if (!rowHeight) return;
    let pos = max(0, min(116, Math.round(rows.scrollTop / rowHeight)));
    if (pos === idx) return;
    items[idx]?.classList.remove("active");
    idx = pos;
    items[idx].classList.add("active");
    choose.value = idx;
    $("#count").textContent = String(idx + 1).padStart(3, "0") + " / 117";
  }
  function go(index, smooth = false) {
    rows.scrollTo({
      top: index * parseFloat(getComputedStyle(items[0]).height),
      behavior: smooth ? "smooth" : "instant",
    });
    highlight();
  }
  function layout() {
    let saved = max(idx, 0);
    first.style.height = tail.style.height =
      max(
        0,
        (rows.clientHeight - parseFloat(getComputedStyle(items[0]).height)) / 2,
      ) + "px";
    go(saved);
  }
  rows.onscroll = highlight;
  const rowWatcher = new ResizeObserver(() => {
    if (reading) layout();
  });
  rowWatcher.observe(rows);
  choose.onchange = () => go(Number(choose.value));
  function openReader() {
    if (reading || !mode || performance.now() < start) return;
    smooth.scrollTo(scrollY, { immediate: true, force: true });
    pausedAt = performance.now();
    reading = true;
    pointers.clear();
    clickPoint = null;
    document.body.classList.add("reading");
    reader.hidden = false;
    $("#back").textContent = "← Flower";
    reader.animate([{ opacity: 0 }, { opacity: 1 }], 550);
    layout();
    rows.focus({ preventScroll: true });
  }
  function closeReader() {
    if (!reading) return;
    start += performance.now() - pausedAt;
    reading = false;
    reader.hidden = true;
    document.body.classList.remove("reading");
    $("#back").textContent = "← Back";
    readBtn.focus({ preventScroll: true });
  }
  readBtn.onclick = openReader;
  listen(document, "keydown", (e) => {
    if (reading && e.key === "Escape") closeReader();
    if (
      reading &&
      e.target === rows &&
      ["ArrowDown", "ArrowUp"].includes(e.key)
    ) {
      e.preventDefault();
      go(max(0, min(116, idx + (e.key === "ArrowDown" ? 1 : -1))), true);
    }
  });
  let touchDist = 0;
  listen(
    reader,
    "touchstart",
    (e) => {
      if (e.touches.length === 2) {
        let [a, b] = e.touches;
        touchDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      }
    },
    { passive: true },
  );
  listen(
    reader,
    "touchmove",
    (e) => {
      if (e.touches.length === 2 && touchDist) {
        let [a, b] = e.touches;
        if (
          Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) <
          touchDist * 0.76
        ) {
          touchDist = 0;
          closeReader();
        }
      }
    },
    { passive: true },
  );
  const lens = $("#lens"),
    level = $("#level");
  let dx = 0,
    dy = 0,
    frozen = null,
    labels = [],
    dirty = true,
    screenPts = [],
    selected = -1;
  function resetView() {
    if (frozen !== null && !reading) start = performance.now() - frozen * 1000;

    snapshot = false;
    anchored = [];
    frozen = null;
    zoom = goal = 1;
    gx = gy = dx = dy = 0;
    selected = -1;
    dirty = true;
    document.body.classList.remove("inspecting");
    $("#guide").textContent = "Tap or pinch to zoom · Drag to rotate";
    level.textContent = "1×";
  }
  function boundView() {
    const pad = 80;
    gx = min(pad, max(w * (1 - goal) - pad, gx));
    gy = min(pad, max(h * (1 - goal) - pad, gy));
    dirty = true;
  }
  function nearest(x, y) {
    let best = Infinity,
      pick = null;
    for (const p of screenPts) {
      const dist = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (dist < best) {
        best = dist;
        pick = p;
      }
    }
    return pick;
  }
  const cue = $("#cue"),
    runway = $("#runway");
  const still = document.createElement("canvas");
  let anchored = [],
    snapshot = false;
  function capture() {
    still.width = canvas.width;
    still.height = canvas.height;
    still.getContext("2d").drawImage(canvas, 0, 0);
    anchored = screenPts.slice().sort((a, b) => b.depth - a.depth);
    snapshot = true;
  }
  function tweenView() {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.globalAlpha = 1 - 0.93 * ease((zoom - 1) / 4);
    c.drawImage(still, dx * d, dy * d, still.width * zoom, still.height * zoom);
    c.globalAlpha = 1;
    screenPts = [];
    for (const p of anchored) {
      let x = dx + p.x * zoom,
        y = dy + p.y * zoom;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      screenPts.push({ x, y, i: p.i, angle: p.angle, depth: p.depth });
    }
    inscriptions();
  }
  let progress = 0,
    goal = 1,
    gx = 0,
    gy = 0,
    lastFrame = 0,
    scrollGesture = false;
  const smooth = new Lenis({
    lerp: 0.095,
    smoothWheel: true,
    autoRaf: false,
    virtualScroll: ({ event, deltaY }) => {
      if (reading || holding) return false;
      if (!mode) return true;
      if (event.type !== "wheel") return true;
      if (lens.hidden) {
        event.preventDefault();
        return false;
      }
      const x = event.clientX,
        y = event.clientY;
      if (
        event.target === canvas &&
        (frozen !== null || event.ctrlKey || (deltaY < 0 && overFlower(x, y)))
      ) {
        event.preventDefault();
        const delta = max(-150, min(150, deltaY));
        magnify(
          goal * Math.exp(-delta * (event.ctrlKey ? 0.009 : 0.0025)),
          x,
          y,
        );
        return false;
      }
      if (frozen !== null || cue.hidden) {
        event.preventDefault();
        return false;
      }
      return true;
    },
  });
  function overFlower(x, y) {
    for (const p of screenPts)
      if (abs(x - p.x) < 18 && abs(y - p.y) < 18) return true;
    return false;
  }
  let quoteHeight = 0;
  const quoteWatcher = new ResizeObserver(() => {
    if (end.offsetHeight) quoteHeight = end.offsetHeight;
  });
  quoteWatcher.observe(end);
  function quoteBox() {
    const top = w < 760 && h > 520 ? max(143, h * 0.18) : max(18, h * 0.075);
    const bottom = h - (quoteHeight || h * 0.31) - max(6, h * 0.012);
    const available = max(80, bottom - top);
    return {
      cy: top + available * 0.5,
      space: available,
      wide: w * (w < 760 ? 0.72 : 0.76),
    };
  }
  function quoteScroll() {
    if (!mode || reading || frozen !== null) return;
    progress = cl(scrollY / max(1, smooth.limit));
    const a = ease((progress - 0.12) / 0.8);
    end.hidden = progress < 0.01;
    if (!end.hidden && end.offsetHeight) quoteHeight = end.offsetHeight;
    end.style.opacity = a;
    end.style.transform = "translateY(" + (1 - a) * 85 + "px)";
    end.inert = progress < 0.65;
    document.body.classList.toggle("finished", progress > 0.61);
    cue.style.opacity = 1 - cl(progress * 3);
    cue.style.pointerEvents = progress > 0.32 ? "none" : "auto";
  }
  smooth.on("scroll", quoteScroll);
  function switchPage(play) {
    runway.hidden = !play;
    progress = 0;
    end.hidden = true;
    smooth.resize();
    smooth.scrollTo(0, { immediate: true, force: true });
    cue.hidden = true;
    cue.style.opacity = 1;
    cue.style.pointerEvents = "auto";
  }
  function toQuote() {
    if (!cue.hidden) smooth.scrollTo("bottom", { duration: 1.2 });
  }
  cue.onclick = toQuote;
  function approach(now) {
    let dt = min(50, max(1, now - lastFrame));
    lastFrame = now;
    if (frozen === null || reading) return;
    if (goal === zoom && dx === gx && dy === gy) {
      if (goal === 1) resetView();
      return;
    }
    let k = 1 - Math.exp(-dt / (pointers.size ? 60 : 155));
    let next = zoom * Math.pow(goal / zoom, k);
    let f = abs(goal - zoom) < 0.0001 ? k : (next - zoom) / (goal - zoom);
    dx = lerp(dx, gx, f);
    dy = lerp(dy, gy, f);
    zoom = next;
    if (abs(goal - zoom) < 0.002 && abs(gx - dx) + abs(gy - dy) < 0.8) {
      zoom = goal;
      dx = gx;
      dy = gy;
      if (goal === 1) {
        resetView();
        return;
      }
    }
    level.textContent = (zoom < 10 ? zoom.toFixed(1) : Math.round(zoom)) + "×";
    dirty = true;
  }
  function fit() {
    if (frozen === null) return;
    goal = 1;
    gx = gy = 0;
    selected = -1;
  }
  function magnify(to, x, y, cx = x, cy = y) {
    if (!mode || reading || lens.hidden) return;
    to = max(1, min(72, to));
    if (to <= 1.005) {
      fit();
      return;
    }
    if (frozen === null) {
      smooth.scrollTo(scrollY, { immediate: true, force: true });
      capture();
      frozen = lastPose;
      document.body.classList.add("inspecting");
      $("#guide").textContent = "Drag to explore · Fit to return";
    }
    let r = to / goal;
    gx = cx - (x - gx) * r;
    gy = cy - (y - gy) * r;
    goal = to;
    boundView();
  }
  function pick(x, y) {
    let p =
      labels.find(
        (q) => abs(q.x - x) < q.width / 2 + 6 && abs(q.y - y) < q.height / 2,
      ) || nearest(x, y);
    if (!p || Math.hypot(x - p.x, y - p.y) > max(50, zoom * 8)) return;
    selected = p.i;
    gx = dx;
    gy = dy;
    goal = zoom;
    magnify(
      zoom < 3 ? 5 : zoom < 8 ? 11 : zoom < 16 ? 18 : zoom,
      p.x,
      p.y,
      w / 2,
      h / 2,
    );
  }
  function step(up) {
    let next = goal * (up ? 1.55 : 1 / 1.55);
    magnify(next, w / 2, h * (goal === 1 ? 0.4 : 0.5));
  }
  $("#plus").onclick = () => step(true);
  $("#minus").onclick = () => step(false);
  $("#fit").onclick = fit;
  listen(document, "keydown", (e) => {
    if (!mode || reading || lens.hidden) return;
    if (e.key === "Escape" || e.key === "0") fit();
    if (e.key === "+" || e.key === "=") step(true);
    if (e.key === "-") step(false);
  });
  canvas.onpointerdown = (e) => {
    if (lens.hidden) return;
    if (!pointers.size) scrollGesture = false;
    if (
      e.pointerType === "touch" &&
      !pointers.size &&
      frozen === null &&
      !cue.hidden &&
      (!overFlower(e.clientX, e.clientY) || e.clientY > h * 0.75)
    )
      scrollGesture = true;
    if (pointers.size) scrollGesture = false;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    clickPoint = pointers.size === 1 ? [e.clientX, e.clientY] : null;
  };
  function midpoint() {
    let [a, b] = [...pointers.values()];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  }
  canvas.onpointermove = (e) => {
    const a = pointers.get(e.pointerId);
    if (!a || reading) return;
    let prev = pointers.size === 2 ? distance() : 0,
      before = prev ? midpoint() : null;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (
      clickPoint &&
      Math.hypot(e.clientX - clickPoint[0], e.clientY - clickPoint[1]) > 6
    )
      clickPoint = null;
    if (scrollGesture) {
      smooth.scrollTo(smooth.targetScroll + a[1] - e.clientY, { lerp: 0.22 });
      return;
    }
    if (prev) magnify((goal * distance()) / prev, ...before, ...midpoint());
    else if (frozen !== null) {
      gx += e.clientX - a[0];
      gy += e.clientY - a[1];
      boundView();
    } else {
      turn += (e.clientX - a[0]) * 0.008;
      tilt = max(-0.94, min(0.94, tilt + (e.clientY - a[1]) * 0.006));
    }
  };
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    if (clickPoint && !scrollGesture) pick(...clickPoint);
    clickPoint = null;
  };
  canvas.onpointercancel = (e) => {
    clickPoint = null;
    pointers.delete(e.pointerId);
  };
  // Use the actual projected particle and language ID. Cull overlapping text in depth order.
  function inscriptions() {
    labels = [];
    const blend = ease((zoom - 1.6) / 3.4);
    if (!blend) return;
    c.setTransform(d, 0, 0, d, 0, 0);
    const occupied = new Set(),
      font = min(36, 15 + zoom * 0.55, w / 15);
    let sorted = [],
      cells = new Set();
    for (let p of screenPts) {
      if (p.x < 2 || p.y < 4 || p.x > w - 2 || p.y > h - 4) continue;
      let cell = Math.floor(p.x / 36) + Math.floor(p.y / 26) * 1000;
      if (cells.has(cell) && p.i !== selected) continue;
      cells.add(cell);
      sorted.push(p);
    }
    sorted.sort(
      (a, b) => (b.i === selected) - (a.i === selected) || b.depth - a.depth,
    );
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const p of sorted) {
      let [lang, phrase] = messages[p.i % 117],
        active = selected === p.i;
      if (cpu) {
        const entry = window.roseItems[p.i];
        if (entry) {
          lang = entry.lang;
          phrase = entry.text;
        }
      } else if (started3D) {
        const entry = window.roseWords.get(window.bloomEntries[p.i]);
        if (entry) {
          lang = entry.lang;
          phrase = entry.text;
        }
      }
      let size = font * (active ? 1.25 : 1),
        tiltAngle = sin(p.angle) * 0.15;
      c.font = "600 " + size + "px Georgia,serif";
      let width = min(w * 0.84, 303, c.measureText(phrase).width),
        height = size * 1.6 + 15 + abs(tiltAngle) * width;
      let l = Math.floor((p.x - width / 2 - 7) / 12),
        r = Math.ceil((p.x + width / 2 + 7) / 12),
        top = Math.floor((p.y - height / 2) / 12),
        bottom = Math.ceil((p.y + height / 2) / 12);
      let blocked = false;
      for (let yy = top; yy <= bottom && !blocked; yy++)
        for (let xx = l; xx <= r; xx++)
          if (occupied.has(yy * 10000 + xx)) {
            blocked = true;
            break;
          }
      if (blocked) continue;
      labels.push({ ...p, width, height });
      for (let yy = top; yy <= bottom; yy++)
        for (let xx = l; xx <= r; xx++) occupied.add(yy * 10000 + xx);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(tiltAngle);
      c.globalAlpha = blend * (active ? 1 : 0.91);
      c.shadowColor = "#08050d";
      c.shadowBlur = 7;
      c.fillStyle = active
        ? "#fff9ef"
        : (p.green ?? p.i < 3386)
          ? "#9ff2cb"
          : "#ffb1c7";
      c.fillText(phrase, 0, 2, width);
      c.font = "500 " + (active ? 12 : 10) + "px Arial,sans-serif";
      c.fillStyle = active
        ? "#fff3da"
        : (p.green ?? p.i < 3386)
          ? "#76c7ab"
          : "#db91ab";
      c.fillText(lang.toUpperCase(), 0, -size * 0.73 - 5);
      c.restore();
    }
    c.globalAlpha = 1;
  }
  let lastPose = 0;
  const colors = [
    "#ffb3c1",
    "#ff7899",
    "#fc628e",
    "#ffdae0",
    "#e34971",
    "#8ae7be",
    "#4db68e",
    "#c2ffe0",
  ];
  const atlas = document.createElement("canvas");
  atlas.width = 2048;
  atlas.height = 64 * 15 * 8;
  const ac = atlas.getContext("2d");
  function tile(id, k) {
    return [(id % 8) * 256, (Math.floor(id / 8) + 15 * k) * 64];
  }
  function paintAtlas(entries) {
    ac.clearRect(0, 0, atlas.width, atlas.height);
    for (let k = 0; k < 8; k++)
      entries.forEach((m, i) => {
        let [x, y] = tile(i, k);
        ac.font = "bold 34px Georgia,serif";
        ac.textAlign = "center";
        ac.textBaseline = "middle";
        ac.fillStyle = colors[k];
        ac.fillText(m[1], x + 128, y + 32, 248);
      });
  }
  paintAtlas(messages);
  const small = document.createElement("canvas");
  small.width = 512;
  small.height = atlas.height / 4;
  const sc = small.getContext("2d");
  sc.imageSmoothingQuality = "high";
  sc.drawImage(atlas, 0, 0, small.width, small.height);
  let pts = [];
  function add(a, b, angle, slope, col, len, layer = 0) {
    let id = pts.length % 117,
      [sx, sy] = tile(id, col),
      r = rand(),
      z = rand(),
      q = rand() * 6.28;
    pts.push({
      x: a[0],
      y: a[1],
      z: a[2],
      dx: b[0] - a[0],
      dy: b[1] - a[1],
      dz: b[2] - a[2],
      angle,
      slope,
      sx,
      sy,
      len,
      layer,
      delay: pow(r, 2.35) * 7.8,
      ix: cos(q) * (100 + z * 680),
      iy: (rand() - 0.5) * 770,
      iz: sin(q) * 470,
      alpha: 0.54 + rand() * 0.45,
    });
  }
  // Curved lettering across the stem and three folded leaves
  for (let i = 0; i < 986; i++) {
    let u = i / 986,
      a = i * 2.4,
      r = 4.8 - u * 2,
      y = u * 300;
    let p = [r * cos(a) + 10 * sin(u * 5), y, r * sin(a)];
    add(p, p, a, 1.38, 5 + (i % 2), 13);
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 800; i++) {
      let u = ((i % 40) + 0.5) / 40,
        v = (Math.floor(i / 40) - 9.5) / 10,
        a = 0.3 + j * 2.55,
        r = u * (j == 1 ? 126 : 101),
        f = sin(u * PI),
        q = v * 36 * f;
      let leaf = (o) => [
        10 * sin((93 + j * 69) / 60) + r * cos(a) * o - q * sin(a) * o,
        93 + j * 69 - r * (1 - o * 0.68) - f * 17 + abs(v) * f * 10 + q * 0.24,
        r * sin(a) * o + q * cos(a) * o,
      ];
      add(
        leaf(0.09),
        leaf(1),
        a,
        -0.37 + 0.44 * u,
        5 + (i % 7 === 0 ? 2 : i % 2),
        13.5,
      );
    }
  // Each whorl opens from the outer edge toward the centre.
  let n = 0;
  for (let l = 0; l < 5; l++)
    for (let j = 0; j < 6 + l; j++) {
      let a = (2 * PI * j) / (6 + l) + l * 2.401,
        z = rand() * 13,
        skew = rand() * 0.26;
      for (let i = 0; i < 470; i++) {
        let u = Math.sqrt((Math.floor(i / 20) + 0.2 + rand() * 0.35) / 24),
          v = ((i % 20) + rand() * 0.55 - 9.8) / 10;
        let A = a + v * (0.9 - l * 0.065) + 0.62 * (1 - u) + skew;
        let ripple = (sin(7 * v + a) * 4 + cos(11 * v + a) * 2) * u ** 5;
        let R = (38 + 10 * l) * sin(2.65 * u) * (1 - 0.12 * v * v) + ripple;
        let Y = -(165 - l * 9 + z) * u + v * v * 22 * u + ripple;
        let r =
          (52 + 35 * l) * (sin(1.76 * u) - 0.09 * u ** 4) * (1 - 0.18 * v * v) +
          ripple;
        let y =
          -(92 - l * 11 + z) * sin(2.05 * u) +
          u ** 4 * (l * 17 - 44) +
          v * v * u * 23 +
          ripple +
          sin(A * 3) * 4 * u;
        let shade = rand(),
          k =
            u > 0.968
              ? 3
              : shade < 0.15
                ? 0
                : shade < 0.43
                  ? 1
                  : shade < 0.76
                    ? 2
                    : 4;
        add(
          [cos(A) * R, Y, sin(A) * R],
          [cos(A) * r, y, sin(A) * r],
          A + 1.57,
          v * 0.34 + sin(A) * 0.14,
          k,
          10 + u * 5 + l * 0.55,
          4 - l,
        );
      }
    }
  const motes = Array.from({ length: 235 }, () => [
    rand(),
    rand(),
    rand(),
    rand() * 6.28,
  ]);
  function atmosphere(t) {
    bg.setTransform(d, 0, 0, d, 0, 0);
    bg.clearRect(0, 0, w, h);
    for (let [x, y, r, a] of motes) {
      bg.fillStyle = "rgba(255,220,213," + (0.28 + 0.23 * sin(t + a)) + ")";
      bg.fillRect(x * w + sin(t * 0.3 + a) * 8, y * h, 1.6 * r, 1.6 * r);
    }
    if (mode) {
      for (let [x, y, r, a] of motes.slice(0, 26)) {
        bg.save();
        bg.translate(
          w * x + 28 * sin(t * 0.53 + a),
          ((y + t * (0.03 + r * 0.038)) % 1) * (h + 50) - 22,
        );
        bg.rotate(a + t * 0.66);
        bg.scale(0.6 + r * 0.65, 0.26 + 0.72 * abs(cos(a + t)));
        bg.fillStyle = r > 0.5 ? "#ffbfce" : "#ff96afab";
        bg.shadowColor = "#ff698e";
        bg.shadowBlur = 6;
        bg.beginPath();
        bg.moveTo(0, 6);
        bg.bezierCurveTo(-13, -1, -6, -10, 0, -5);
        bg.bezierCurveTo(7, -10, 11, 1, 0, 6);
        bg.fill();
        bg.restore();
      }
    }
  }
  const metrics = $("#metrics"),
    phases = $("#phases"),
    nums = metrics.querySelectorAll("strong");
  const arrivals = pts.map((p) => p.delay + 1.95).sort((a, b) => a - b);
  const firstArrival = messages
    .map((_, id) => {
      let first = Infinity;
      for (let j = id; j < pts.length; j += 117)
        first = min(first, pts[j].delay + 1.95);
      return first;
    })
    .sort((a, b) => a - b);
  function countAt(arr, t) {
    let lo = 0,
      hi = arr.length;
    while (lo < hi) {
      let mid = (lo + hi) >> 1;
      if (arr[mid] <= t) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  function updateStats(t) {
    let tick = t + 0.95;
    nums[0].textContent = countAt(arrivals, tick).toLocaleString("en-US");
    nums[1].textContent = countAt(firstArrival, tick);
    [0, 1.1, 5.1, progress > 0.61 ? 0 : Infinity].forEach((at, i) =>
      phases.children[i].classList.toggle("lit", t >= at),
    );
  }

  function draw(t, preview) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    const mobile = w < 721 && h > 520;
    let open = preview ? 1 : ease((t - 6) / 7),
      final = ease(progress),
      hold = preview ? 0 : ease((t - 11) / 5);
    let size = preview
      ? mobile
        ? min(h * 0.00066, w * 0.0014)
        : min(w * 0.00113, h * 0.00145)
      : min(w / (mobile ? 546 : 497), h / (mobile ? 800 : 688)) *
        (1 + open * 0.08 - final * 0.35) *
        zoom;
    const box = quoteBox();
    size = lerp(size, min(box.wide / 495, box.space / 560) * zoom, final);
    screenPts = [];
    let X = (w / 2) * zoom + dx,
      Y = lerp(h * 0.49, box.cy, final) * zoom + dy;
    let spin = t * 0.22 + turn,
      til = 0.11 + 0.48 * hold + 0.14 * sin(t * 0.74) - 0.25 * final + tilt;
    let cs = cos(spin),
      sn = sin(spin),
      ct = cos(til),
      st = sin(til);
    let order = [0, 1, 2, 3, 4].map((l) =>
      preview ? 1 : ease((t - 5.1 - l * 0.86) / 4.6),
    );
    let g = c.createRadialGradient(
      X * d,
      (Y - 62 * size) * d,
      0,
      X * d,
      (Y - 62 * size) * d,
      310 * size * d,
    );
    g.addColorStop(0, "#fe759637");
    g.addColorStop(1, "#e36a8a00");
    c.fillStyle = g;
    c.fillRect(0, 0, w * d, h * d);
    for (let i = 0; i < pts.length; i++) {
      let p = pts[i],
        o = order[p.layer],
        f = preview ? 1 : ease((t - p.delay + 1.7) / 3.65);
      if (f === 0) continue;

      let x = p.x + p.dx * o,
        y = p.y + p.dy * o,
        z = p.z + p.dz * o;
      let xx = x * cs - z * sn,
        zz = x * sn + z * cs;
      let yy = y * ct + zz * st,
        depth = zz * ct - y * st;
      let fly = 1 - f;
      if (fly) {
        xx = xx * f + fly * (p.ix + sin(t * 1.4 + i) * 84);
        yy = yy * f + fly * p.iy;
        depth = depth * f + p.iz * fly;
      }
      let scale = (size * 840) / (900 - depth),
        px = X + xx * scale,
        py = Y + (yy + (preview ? 0 : pan)) * scale;
      let len = scale * p.len * (1 + fly * 1.8);
      if (px < -len || px > w + len || py < -len || py > h + len) continue;
      let a = p.angle + spin,
        slope = (p.slope + sin(a) * st * 0.88) * f;
      screenPts.push({ x: px, y: py, i, depth, angle: slope });
      let ax = cos(slope),
        ay = sin(slope),
        s = len * d;
      c.setTransform(ax * s, ay * s, -ay * s, ax * s, px * d, py * d);
      c.globalAlpha = cl(
        p.alpha *
          (0.8 + depth * 0.0017) *
          (1 - 0.982 * ease((zoom - 1.4) / 3.6)) *
          (1 - 0.48 * fly) *
          (preview ? 0.91 : 1),
      );
      if (s > 41)
        c.drawImage(atlas, p.sx, p.sy, 256, 64, -0.5, -0.125, 1, 0.25);
      else
        c.drawImage(small, p.sx / 4, p.sy / 4, 64, 16, -0.5, -0.125, 1, 0.25);
    }
    c.globalAlpha = 1;
    inscriptions();
  }
  function constellation(t) {
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, w, h);
    let phone = w < 761 && h > 520,
      X = w * (phone ? 0.55 : 0.747),
      Y = h * (phone ? 0.684 : 0.48) - scrollY,
      R = phone ? min(w * 0.31, h * 0.153) : min(h * 0.285, w * 0.184);
    if (Y < -R * 2) return;
    let g = c.createRadialGradient(X, Y, 0, X, Y, R * 1.43);
    g.addColorStop(0, "#ff7f8c34");
    g.addColorStop(0.65, "#ac475d13");
    g.addColorStop(1, "#fc839800");
    c.fillStyle = g;
    c.fillRect(X - 2 * R, Y - 2 * R, 4 * R, 4 * R);
    for (let i = 0; i < 2600; i++) {
      let p = pts[i],
        a = i * 2.4 + 0.18 * t,
        rad = 1 - (0.78 * p.delay) / 8,
        drift = sin(i * 28.35 + t * 0.5) * 0.038 + p.ix * 0.00013;
      let x = sin(a) ** 3,
        y =
          -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16 -
          0.13;
      let r = (rad + drift) * (1 + 0.024 * sin(t * 2.1)),
        px = X + R * (x * r + drift),
        py = Y + R * (y * r + drift * 0.7),
        sz = 0.4 + 1.5 * (0.5 + 0.5 * sin(i * 3.7 + t)) ** 4;
      c.globalAlpha = 0.24 + 0.7 * (0.5 + 0.5 * cos(i * 1.8 + t));
      c.fillStyle = i % 3 ? "#ff9cac" : "#ffe4cb";
      if (i % 91 === 0) {
        c.fillRect(px - 3, py, 7, 1);
        c.fillRect(px, py - 3, 1, 7);
      } else c.fillRect(px, py, sz, sz);
    }
    c.globalAlpha = 1;
  }
  const rose = $("#rose");
  let engine = null,
    attempted = false,
    started3D = false,
    rosePoints = null;
  let cpu = null;
  function projectRose(t) {
    if (!cpu) return false;
    const { flower, curve } = cpu,
      attr = flower.attributes,
      time = t * 1.14,
      head = flower.headBase;
    const tip = curve.getPoint(0.06 + 0.94 * ease((time - 1) / 13.5)),
      bud = 0.16 + 0.84 * ease((time - 0.4) / 10),
      bloom = ease((time - 10) / 13),
      leaves = ease((time - 8.5) / 7.5),
      out = ease((time - 22) / 5);
    const q = ease(progress),
      box = quoteBox();
    const az =
        0.55 + Math.min(time, 30) * 0.115 + turn + max(0, time - 30) * 0.055,
      el = 0.23 + 0.3 * ease((time - 10) / 11) - 0.37 * out + tilt;
    const ca = cos(az),
      sa = sin(az),
      ce = cos(lerp(el, 0.15, q)),
      se = sin(lerp(el, 0.15, q)),
      focus = lerp(lerp(tip.y + 0.6, 3.4, out), 3.66, q);
    const radius = lerp(5.4 + 4 * ease(time / 19) + 6 * out, 24, q),
      unit = lerp(
        (min(w / 10.8, h / 10.8) * 13) / radius,
        min(box.wide / 8.9, box.space / 8.85),
        q,
      );
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    screenPts = [];
    let n = 0;
    for (let i = 0; i < flower.count; i++) {
      let k = i * 4,
        j = i * 3,
        part = attr.iMeta[k],
        delay = attr.iFrom[k + 3];
      let a =
        part === 0
          ? cl((0.06 + 0.94 * ease((time - 1) / 13.5) - delay + 0.06) / 0.08)
          : part === 1
            ? cl((ease((time - 4.5) / 8.5) - delay * 0.72) / 0.28)
            : cl(((time - 0.4) / 22 - delay * 0.94) / 0.06);
      if (!a) continue;
      let f =
        part === 1
          ? ease((leaves - attr.iMeta[k + 1] * 0.6) / 0.4)
          : part > 2
            ? ease((bloom - attr.iMeta[k + 1]) / 0.26)
            : 1;
      let x = lerp(attr.iPos0[j], attr.iPos1[j], f),
        y = lerp(attr.iPos0[j + 1], attr.iPos1[j + 1], f),
        z = lerp(attr.iPos0[j + 2], attr.iPos1[j + 2], f);
      if (part > 1) {
        x = tip.x + (x - head.x) * bud;
        y = tip.y + (y - head.y) * bud;
        z = tip.z + (z - head.z) * bud;
      }
      let fly = (1 - a) ** 2;
      x += fly * attr.iFrom[k];
      y += fly * attr.iFrom[k + 1] - focus;
      z += fly * attr.iFrom[k + 2];
      let dep = x * sa + z * ca,
        depth = dep * ce + y * se,
        scale = (unit * radius) / max(1, radius - depth);
      let px = w * 0.5 + scale * (x * ca - z * sa),
        py = lerp(h * 0.5, box.cy, q) - scale * (y * ce - dep * se);
      let angle = Math.atan2(
        -attr.iTan1[j + 1] * ce +
          (attr.iTan1[j] * sa + attr.iTan1[j + 2] * ca) * se,
        attr.iTan1[j] * ca - attr.iTan1[j + 2] * sa,
      );
      if (cos(angle) < 0) angle += PI;
      angle *= 1 - fly;
      const green = part < 2 || part === 4,
        id = window.roseItems[i].id,
        shade = green
          ? 5 + (i % 2)
          : attr.iColor[k] > 0.78
            ? 3
            : attr.iColor[k] > 0.47
              ? 0
              : (i % 3) + 1;
      const len = max(3, attr.iShape[k] * scale * (part > 1 ? bud : 1)) * d;
      const u = len * cos(angle),
        v = len * sin(angle);
      c.setTransform(u, v, -v, u, px * d, py * d);
      c.globalAlpha = cl(a * (0.83 + depth * 0.065));
      c.drawImage(
        small,
        (id % 8) * 64,
        (Math.floor(id / 8) + 15 * shade) * 16,
        64,
        16,
        -0.5,
        -0.125,
        1,
        0.25,
      );
      screenPts.push({ x: px, y: py, i, depth, angle, green });
      n++;
    }
    c.globalAlpha = 1;
    nums[0].textContent = n.toLocaleString("en-US");
    return true;
  }

  function prepareRose() {
    if (attempted || !window.createRose) return;
    attempted = true;
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      const ext = gl?.getExtension("WEBGL_debug_renderer_info");
      const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
      if (!gl || /swiftshader|llvmpipe|software/i.test(gpu)) {
        window
          .makeFlower()
          .then((info) => {
            if (disposed) return;
            cpu = info;
            paintAtlas(info.atlas.entries.map((e) => [e.lang, e.text]));
            sc.clearRect(0, 0, small.width, small.height);
            sc.drawImage(atlas, 0, 0, small.width, small.height);
            console.info("Flower ready", info.flower.count);
          })
          .catch(console.warn);
        return;
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      engine = window.createRose();
    } catch {}
  }
  const moduleScript = document.createElement("script");
  moduleScript.type = "module";
  moduleScript.src = "/rose.js";
  moduleScript.onload = () => {
    if (
      !disposed &&
      ($("#number").getBoundingClientRect().top < innerHeight || mode)
    )
      prepareRose();
  };
  if (!window.createRose) document.head.append(moduleScript);
  const revealStory = new IntersectionObserver(
    (items) => {
      for (const item of items)
        if (item.isIntersecting) {
          item.target.classList.add("in");
          if (item.target.closest("#number")) prepareRose();
          revealStory.unobserve(item.target);
        }
    },
    { threshold: 0.18 },
  );
  document.querySelectorAll(".story>*").forEach((el) => {
    el.classList.add("inside");
    revealStory.observe(el);
  });
  function useRose(t) {
    if (
      !window.roseTimeline ||
      !window.sceneCamera ||
      !window.bloomData ||
      !window.roseUniforms
    )
      return false;
    if (!started3D) {
      if (t > 3) return false;
      started3D = true;
      document.body.classList.add("hasRose");
    }
    const time = t * 1.14;
    const state = window.bloomState;
    Object.assign(state, {
      time,
      turn,
      tilt,
      dx,
      dy,
      zoom,
      quote: ease(progress),
      box: quoteBox(),
    });
    window.roseTimeline.time(Math.min(30, time), true);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    const data = window.bloomData,
      attr = data.attributes,
      u = window.roseUniforms;
    const cam = window.sceneCamera,
      V = cam.matrixWorldInverse.elements,
      P = cam.projectionMatrix.elements;
    let tally = 0;
    const kinds = new Set();
    if (frozen !== null && rosePoints) return (tweenView(), true);
    if (!rosePoints || frozen === null) {
      rosePoints = [];
      const tip = window.sceneTip,
        base = data.headBase;
      for (let i = 0; i < data.count; i++) {
        const j = i * 3,
          k = i * 4,
          part = attr.iMeta[k],
          delay = attr.iFrom[k + 3];
        const arrived =
          part === 0
            ? u.uGrow.value * 1.07 - delay > 0.035
            : part === 1
              ? u.uLeaf.value - delay * 0.72 > 0.14
              : u.uAssemble.value - delay * 0.94 > 0.03;
        if (!arrived) continue;
        tally++;
        kinds.add(window.bloomEntries[i]);
        const q =
          part === 1
            ? cl((u.uLeafOpen.value - attr.iMeta[k + 1] * 0.6) / 0.4)
            : part > 2
              ? cl((u.uBloom.value - attr.iMeta[k + 1]) / 0.26)
              : 1;
        const f = q * q * (3 - 2 * q);
        let x = lerp(attr.iPos0[j], attr.iPos1[j], f),
          y = lerp(attr.iPos0[j + 1], attr.iPos1[j + 1], f),
          z = lerp(attr.iPos0[j + 2], attr.iPos1[j + 2], f);
        if (part > 1) {
          x = tip.x + (x - base.x) * u.uBudScale.value;
          y =
            tip.y -
            0.3 -
            0.5 * u.uBudScale.value +
            (y - base.y) * u.uBudScale.value;
          z = tip.z + (z - base.z) * u.uBudScale.value;
        }
        const dep = -(V[2] * x + V[6] * y + V[10] * z + V[14]);
        if (dep <= 0) continue;
        const px =
          w *
          0.5 *
          (1 + (P[0] * (V[0] * x + V[4] * y + V[8] * z + V[12])) / dep - P[8]);
        const py =
          h *
          0.5 *
          (1 - (P[5] * (V[1] * x + V[5] * y + V[9] * z + V[13])) / dep + P[9]);
        rosePoints.push({
          x: px,
          y: py,
          i,
          depth: -dep,
          angle: attr.iTan1[j + 1],
          green: part < 2 || part === 4,
        });
      }
      screenPts = rosePoints;
      nums[0].textContent = tally.toLocaleString("en-US");
      nums[1].textContent = kinds.size;
    }
    if (snapshot) {
      screenPts = [];
      for (const p of anchored) {
        let x = dx + p.x * zoom,
          y = dy + p.y * zoom;
        if (x > 0 && x < w && y > 0 && y < h) screenPts.push({ ...p, x, y });
      }
      inscriptions();
    }
    return true;
  }
  window.bloomState = {
    time: 0,
    turn: 0,
    tilt: 0,
    dx: 0,
    dy: 0,
    zoom: 1,
    quote: 0,
  };

  function frame(now) {
    frameId = requestAnimationFrame(frame);
    smooth.raf(now);
    approach(now);
    if (now - last < (frozen !== null ? 12 : mode || holding ? 30 : 50)) return;
    last = now;
    atmosphere(now / 1000);
    if (holding) {
      let f = cl((now - down) / 2050);
      $("#ring").style.strokeDashoffset = 314 * (1 - f);
      $("#hint").textContent =
        f > 0.6 ? "Almost. Don’t let go." : "Keep holding…";
      $("#egg").style.scale = 1 + f * 0.29;
    } else $("#egg").style.scale = 1;
    if (!mode) {
      canvas.hidden = false;
      canvas.style.pointerEvents = "none";
      constellation(now / 1000);
      return;
    }
    if (reading) return;
    let t = frozen ?? (now - start) / 1000;
    if (t < 0) {
      c.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    $("#gift").hidden = true;
    canvas.style.pointerEvents = "auto";
    metrics.hidden = phases.hidden = false;
    if (frozen === null) updateStats(t);
    cue.hidden = t < (started3D || cpu ? 19 : 12);
    if (cue.hidden && scrollY > 0)
      smooth.scrollTo(0, { immediate: true, force: true });
    readBtn.hidden = t < 4;
    lens.hidden = $("#guide").hidden = t < 5.1;
    if (frozen !== null && !dirty) return;
    lastPose = frozen ?? t;
    if (!useRose(lastPose)) {
      if (snapshot) tweenView();
      else if (!projectRose(lastPose)) draw(lastPose, false);
    }
    dirty = false;
  }
  frameId = requestAnimationFrame(frame);

  return function cleanup() {
    disposed = true;
    cancelAnimationFrame(frameId);
    abort.abort();
    clearTimeout(holdTimer);
    window.onresize = previousResize;
    smooth.destroy();
    revealStory.disconnect();
    rowWatcher.disconnect();
    quoteWatcher.disconnect();
    stopSong();
    ctx?.close().catch(() => {});
    engine?.unmount();
    rows.replaceChildren();
    choose.replaceChildren();
    moduleScript.onload = null;
    moduleScript.remove();
    document.body.classList.remove(
      "play",
      "reading",
      "finished",
      "hasRose",
      "inspecting",
    );
  };
}
