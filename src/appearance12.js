// Native CSS cursors. Each tool targets the center, except for the normal pointer.
const validHex12 = (x) => typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x);
const storedPointer12 = readPref09("imagi.pointer12", {}),
  pointer12 = {
    enabled: storedPointer12.enabled !== false,
    scale: [75, 100, 125, 150, 175, 200].includes(storedPointer12.scale)
      ? storedPointer12.scale
      : 100,
  };
const glyph12 = {
  place: "M18 20l5-3 5 3v6l-5 3-5-3z M18 20l5 3 5-3m-5 3v6",
  line: "M18 26v3h3v-3z M21 26l5-5m0-3h3v3h-3z",
  fill: "M18 18h10v10H18z M19 23l4-4m-4 8 8-8m-4 8 4-4",
  erase: "M19 19l9 9m0-9-9 9",
  eraseBox: "M17 17h12v12H17z M21 21l4 4m0-4-4 4",
  select: "M18 21v-3h3m4 0h3v3m0 4v3h-3m-4 0h-3v-3",
  generator: "M18 23a5.5 5.5 0 1 1 11 0a5.5 5.5 0 1 1-11 0z",
  piece: "M21 21h8v8h-8zM18 26V18h8",
  copy: "M18 27l3-5 6-5 2 2-5 6-5 3z M23 18l5 5",
  marker: "M23 30c-2-2-5-6-5-8a5 5 0 1 1 10 0c0 2-3 6-5 8z M23 21v2",
  entity: "M23 18a2 2 0 1 1-.01 0 M23 22v4l-3 3m3-3 3 3m-7-6h8",
  pan: "M5 16h22M16 5v22M5 16l4-4m-4 4 4 4m18-4-4-4m4 4-4 4M16 5l-4 4m4-4 4 4M16 27l-4-4m4 4 4-4",
  orbit:
    "M7 13a10 10 0 0 1 18-2l1 2m0-6v6h-6 M25 19a10 10 0 0 1-18 2l-1-2m0 6v-6h6",
};
function cursorImage12(kind) {
  const n = pointer12.scale * 0.32,
    normal = kind === "normal",
    hot = normal ? Math.round(n / 8) : n / 2;
  const c = kind.startsWith("erase")
    ? "#ff5367"
    : validHex12(appearance09.color)
      ? appearance09.color
      : "#20bfa9";
  const path = normal
    ? "M4 4l3 21 5-6 5 9 4-2-5-9h9z"
    : glyph12[kind] || glyph12.place;
  const cross = ["pan", "orbit", "normal"].includes(kind)
    ? ""
    : "M16 7v6m0 6v6M7 16h6m6 0h6M16 16h.01";
  const code = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${n}" height="${n}" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${cross} ${path}" stroke="#0b1117" stroke-width="4.5"/><path d="${cross}" stroke="white" stroke-width="1.8"/><path d="${path}" stroke="${normal ? "#fff" : c}" fill="${normal ? c : "none"}" stroke-width="${normal ? 1.1 : 2}"/></svg>`;
  return { url: "data:image/svg+xml," + encodeURIComponent(code), hot, n };
}
let ctrl12 = false,
  lastCursor12 = "";
function cursorKind12() {
  if (drag?.rotate || spaceHeld) return "orbit";
  if (
    middle09 &&
    !middle09.moved &&
    mode === "edit" &&
    controls09.pick === "Mouse1"
  )
    return "copy";
  if (drag?.pan) return "pan";
  if (isMarker12()) return "marker";
  if (drag?.region || ctrl12) return "select";
  if (mode === "guide" || contemplation094) return "orbit";
  if (farmView11.active && farmView11.armed) return "entity";
  return tool;
}
function syncCursor12() {
  const root = document.documentElement,
    k = cursorKind12(),
    id = [k, pointer12.enabled, pointer12.scale, appearance09.color].join("/");
  if (id === lastCursor12) return;
  lastCursor12 = id;
  if (!pointer12.enabled) {
    delete root.dataset.cursor12;
    return;
  }
  root.dataset.cursor12 = k;
  for (const [v, name] of [
    ["--mouse12", "normal"],
    ["--tool12", k],
  ]) {
    const img = cursorImage12(name);
    root.style.setProperty(
      v,
      `url("${img.url}") ${img.hot} ${img.hot}, ${name === "normal" ? "auto" : name === "pan" ? "move" : name === "orbit" ? "grab" : "crosshair"}`,
    );
  }
}
const priorTool12 = setTool,
  priorMode12 = setMode,
  priorAppearance12 = applyAppearance09;
setTool = function (...a) {
  const r = priorTool12(...a);
  syncCursor12();
  return r;
};
setMode = function (...a) {
  const r = priorMode12(...a);
  syncCursor12();
  return r;
};
applyAppearance09 = function (...a) {
  const r = priorAppearance12(...a);
  syncCursor12();
  return r;
};
for (const type of [
  "keydown",
  "keyup",
  "click",
  "pointerdown",
  "pointerup",
  "pointercancel",
  "blur",
  "focus",
  "contextmenu",
])
  window.addEventListener(
    type,
    (e) => {
      if (e.type === "blur" && e.target === window) ctrl12 = false;
      else if ("ctrlKey" in e) ctrl12 = e.ctrlKey;
      if (!e.repeat) setTimeout(syncCursor12, 0);
    },
    true,
  );
canvas.addEventListener("pointerenter", (e) => {
  ctrl12 = e.ctrlKey;
  syncCursor12();
});
canvas.addEventListener("pointermove", (e) => {
  if (
    (middle09 && !middle09.moved) ||
    ctrl12 !== e.ctrlKey ||
    (middle09 && lastCursor12.startsWith("copy/"))
  ) {
    ctrl12 = e.ctrlKey;
    syncCursor12();
  }
});
syncCursor12();
function pointerPanel12(body) {
  const el = document.createElement("section");
  el.id = "cursorPrefs12";
  el.className = "settings-extra096";
  el.innerHTML = `<div class="bar12"><h3>Cursores</h3><button id="pointerDefault12">Restablecer</button></div><label><input id="pointerOn12" type="checkbox"> Usar cursores ImagiPlace</label><label class="field">Tamaño <output id="pointerSize12"></output><input id="scale12" type="range" min="75" max="200" step="25"></label><div id="cursors12"></div>`;
  body.insertBefore(el, body.querySelector(".settings-extra096"));
  function draw() {
    $("pointerOn12").checked = pointer12.enabled;
    $("scale12").value = pointer12.scale;
    $("scale12").disabled = !pointer12.enabled;
    $("pointerSize12").textContent = pointer12.scale + " %";
    $("cursors12").innerHTML = [
      "normal",
      "place",
      "erase",
      "select",
      "marker",
      "generator",
    ]
      .map((n, i) => {
        const img = cursorImage12(n);
        return `<img src="${img.url}" width="${img.n}" height="${img.n}" alt="${["Puntero", "Bloque", "Borrar", "Selección", "Marcador", "Figura"][i]}">`;
      })
      .join("");
    syncCursor12();
  }
  function change(enabled, scale) {
    Object.assign(pointer12, { enabled, scale });
    writePref09("imagi.pointer12", pointer12);
    draw();
  }
  $("scale12").oninput = (e) => change(true, +e.target.value);
  $("pointerOn12").onchange = (e) => change(e.target.checked, pointer12.scale);
  $("pointerDefault12").onclick = () => change(true, 100);
  body.addEventListener("input", (e) => {
    if (e.target.id === "customColor09") draw();
  });
  draw();
}
const hexRGB12 = (hex) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgbHex12 = (rgb) =>
  "#" + rgb.map((x) => x.toString(16).padStart(2, "0")).join("");
function hsv12(hex, prior = 0) {
  const [r, g, b] = hexRGB12(hex).map((v) => v / 255),
    v = Math.max(r, g, b),
    d = v - Math.min(r, g, b);
  return [
    d
      ? ((v === r ? (g - b) / d : v === g ? 2 + (b - r) / d : 4 + (r - g) / d) *
          60 +
          360) %
        360
      : prior,
    v ? d / v : 0,
    v,
  ];
}
function colorHex12(h, s, v) {
  return rgbHex12(
    [5, 3, 1].map((i) => {
      const a = (i + h / 60) % 6;
      return Math.round(255 * v * (1 - s * Math.max(0, Math.min(1, a, 4 - a))));
    }),
  );
}
const colorTools12 = {
  customColor09: ["Acento", "#20bfa9"],
  guideColor096: ["Capa actual", "#20bfa9"],
  supportCustom097: ["Bloque con apoyo", "#ffbd55"],
};
function showColor12(input) {
  if (input.disabled || $("color12")) return;
  const [title, def] = colorTools12[input.id],
    old = validHex12(input.value) ? input.value.toLowerCase() : def;
  const store = readPref09("imagi.colors12", {}),
    list = (k) =>
      Array.isArray(store[k])
        ? [...new Set(store[k].filter(validHex12))].slice(0, 10)
        : [];
  let fav = list("favorites"),
    recent = list("recent"),
    [h, s, v] = hsv12(old);
  const el = document.createElement("dialog");
  el.id = "color12";
  el.setAttribute("aria-labelledby", "titleColor12");
  document.body.append(el);
  el.innerHTML = `<div class="bar12"><h2 id="titleColor12">${title}</h2><button id="resetHue12">Restablecer</button></div>
 <div class="pair12"><div><small>Actual</small><div id="old12">${old.toUpperCase()}</div></div><div><small>Nuevo</small><div id="new12"></div></div></div>
 <div id="plane12" tabindex="0" role="group" aria-label="Saturación y valor. Ajusta con las flechas, Mayús para avanzar diez puntos."><i></i></div>
 <input type="range" min="0" max="359.9" step=".1" aria-label="Matiz" id="hue12">
 <div class="channels12"><label>HEX<input id="hex12" maxlength="7" spellcheck="false"></label>${["R", "G", "B"].map((c) => `<label>${c}<input type="number" min="0" max="255" step="1" required id="rgb12${c}"></label>`).join("")}</div>
 <div id="invalid12" role="status"></div>
 <small>Paleta ImagiPlace</small><div id="presets12" class="swatches12"></div>
 <div class="bar12"><small>Favoritos</small><button id="favorite12"></button></div><div id="saved12" class="swatches12"></div>
 <small>Recientes</small><div id="recent12" class="swatches12"></div>
 <div class="bar12"><button id="dismiss12">Cancelar</button><button class="primary" id="applyColor12">Aplicar color</button></div>`;
  const plane = $("plane12"),
    hex = $("hex12"),
    rgb = ["R", "G", "B"].map((c) => $("rgb12" + c)),
    ok = $("applyColor12"),
    choose = $("favorite12");
  function sample(node, value) {
    node.style.backgroundColor = value;
    node.style.color =
      hexRGB12(value).reduce((n, c, i) => n + c * [0.21, 0.72, 0.07][i], 0) >
      130
        ? "#101318"
        : "#fff";
    node.textContent = value.toUpperCase();
  }
  function swatches(id, a) {
    $(id).innerHTML =
      a
        .map(
          (x) =>
            `<button style="background-color:${x}" title="${x}" aria-label="Usar ${x}" data-hex="${x}"></button>`,
        )
        .join("") || "<span>Sin colores guardados</span>";
  }
  function valid(okay) {
    ok.disabled = choose.disabled = !okay;
    $("invalid12").textContent = okay
      ? ""
      : "Escribe seis dígitos HEX o canales RGB enteros de 0 a 255.";
  }
  function draw(skip) {
    const value = colorHex12(h, s, v);
    valid(true);
    sample($("new12"), value);
    if (skip !== hex) hex.value = value.toUpperCase();
    hexRGB12(value).forEach((x, i) => {
      if (skip !== rgb[i]) rgb[i].value = x;
    });
    $("hue12").value = h;
    plane.style.backgroundColor = `hsl(${h} 100% 50%)`;
    plane.firstChild.style.left = s * 100 + "%";
    plane.firstChild.style.top = (1 - v) * 100 + "%";
    plane.setAttribute(
      "aria-description",
      `Saturación ${Math.round(s * 100)} %, valor ${Math.round(v * 100)} %`,
    );
    choose.textContent = fav.includes(value) ? "★ Quitar" : "☆ Guardar";
    el.style.setProperty("--sample12", value);
    if (input.id === "customColor09") {
      el.style.setProperty("--accent", value);
      el.style.setProperty("--accent-ink", $("new12").style.color);
    }
  }
  function use(c, skip) {
    [h, s, v] = hsv12(c, h);
    draw(skip);
  }
  sample($("old12"), old);
  swatches("presets12", Object.values(themes09));
  swatches("saved12", fav);
  swatches("recent12", recent);
  draw();
  el.onclick = (e) => {
    if (e.target.dataset.hex) use(e.target.dataset.hex);
  };
  $("hue12").oninput = (e) => {
    h = +e.target.value;
    draw();
  };
  hex.oninput = () => {
    const c = "#" + hex.value.trim().replace(/^#/, "");
    if (!validHex12(c)) return valid(false);
    use(c, hex);
  };
  for (const box of rgb)
    box.oninput = () => {
      if (rgb.some((c) => !c.validity.valid)) return valid(false);
      use(rgbHex12(rgb.map((c) => +c.value)), box);
    };
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function select(e) {
    const b = plane.getBoundingClientRect();
    s = clamp((e.clientX - b.left) / b.width);
    v = 1 - clamp((e.clientY - b.top) / b.height);
    draw();
  }
  plane.onpointerdown = (e) => {
    if (e.button !== 0) return;
    plane.setPointerCapture(e.pointerId);
    plane.focus();
    select(e);
  };
  plane.onpointermove = (e) => {
    if (plane.hasPointerCapture(e.pointerId)) select(e);
  };
  plane.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const n = e.shiftKey ? 0.1 : 0.01;
    s = clamp(s + n * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")));
    v = clamp(v + n * ((e.key === "ArrowUp") - (e.key === "ArrowDown")));
    draw();
  };
  choose.onclick = () => {
    const c = colorHex12(h, s, v);
    fav = fav.includes(c)
      ? fav.filter((x) => x !== c)
      : [c, ...fav].slice(0, 10);
    swatches("saved12", fav);
    draw();
  };
  $("resetHue12").onclick = () => use(def);
  function dismiss() {
    el.close();
    el.remove();
    input.nextElementSibling?.focus({ preventScroll: true });
  }
  el.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };
  el.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "Enter" && [hex, ...rgb].includes(e.target)) ok.click();
  };
  $("dismiss12").onclick = dismiss;
  ok.onclick = () => {
    const value = colorHex12(h, s, v);
    writePref09("imagi.colors12", {
      favorites: fav,
      recent: [value, ...recent.filter((x) => x !== value)].slice(0, 10),
    });
    dismiss();
    input.value = value;
    for (const name of ["input", "change"])
      input.dispatchEvent(new Event(name, { bubbles: true }));
  };
  el.showModal();
  plane.focus({ preventScroll: true });
}
const previousSettings12 = settingsDialog09;
settingsDialog09 = function (tab = "appearance") {
  previousSettings12(tab);
  const host = $("settingsBody09");
  if (tab !== "appearance" || !host) return;
  const boxes = Array.from(host.querySelectorAll("input[data-color12]"));
  for (const input of boxes) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "colorField12";
    button.id = input.id + "Open";
    button.onclick = () => showColor12(input);
    input.after(button);
  }
  function update() {
    if (guidePrefs096.theme) $("guideColor096").value = guideColor096();
    if (guideSupportPrefs097.color !== "custom")
      $("supportCustom097").value = guideSupportColor097();
    for (const input of boxes) {
      const button = input.nextElementSibling,
        hex = validHex12(input.value) ? input.value : colorTools12[input.id][1];
      button.disabled = input.disabled;
      button.style.setProperty("--chip12", hex);
      button.textContent = hex.toUpperCase();
      button.setAttribute("aria-label", colorTools12[input.id][0] + " " + hex);
    }
  }
  host.addEventListener("change", update);
  update();
  pointerPanel12(host);
};
