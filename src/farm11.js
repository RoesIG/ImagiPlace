"use strict";
const farmView11 = {
  active: false,
  tab: "entities",
  models: true,
  water: true,
  hit: false,
  arrows: true,
  selected: null,
  type: "villager",
  armed: null,
};
const farmPanel11 = inspector11("farmPanel11", "Granjas · Java 26.4", 362, 603);
const farmBtn11 = document.createElement("button");
farmBtn11.id = "farmBtn11";
farmBtn11.textContent = "Granjas";
farmBtn11.title = "Planificar entidades y agua · capas técnicas";
$("guideMode").after(farmBtn11);
const farmHost11 = farmPanel11.querySelector(".inside11");
function farmChanged11() {
  refresh();
  redraw = true;
  scheduleSave();
  syncFarm11();
}
function commitFarm11(after, merged = false) {
  if (world.farm === after) return;
  const before = world.farm;
  ensureEditable05();
  if (!merged) history.push([]);
  history.at(-1).farm11 = { before, after };
  trimHistory05();
  redo = [];
  world.farm = after;
  farmChanged11();
}
async function groupedFarm11(after, change) {
  const prev = history.at(-1),
    owner = world;
  if (massPreview05) throw Error("Termina la vista previa antes de insertar");
  await change();
  if (world !== owner) throw Error("El proyecto cambió durante la operación.");
  if (after !== world.farm) commitFarm11(after, prev !== history.at(-1));
}
function undoFarm11(item, reverse) {
  world.farm = reverse ? item.after : item.before;
  farmView11.selected = null;
  farmView11.armed = null;
  farmChanged11();
}
function writeRef11(e, remove = false) {
  if (mode !== "edit" || massPreview05 || stroke08 || editing)
    throw Error("Finaliza la edición actual antes de modificar referencias");
  const before = world.farm || blankFarm11(),
    old = before.entities.find((a) => a.id === e.id);
  let list = before.entities.filter((a) => a !== old);
  if (!remove) list.push(e);
  const after = validateFarm11({ ...before, entities: list }, world.size);
  for (const a of [old, e])
    if (a && protectedIndex05(world, index(...a.pos.map(Math.floor))))
      throw Error("La referencia toca una zona protegida.");
  farmView11.selected = remove ? null : e.id;
  farmView11.armed = null;
  farmView11.models = true;
  commitFarm11(after);
}
function safety11(fn) {
  try {
    return fn();
  } catch (e) {
    notice(e.message, true);
    if ($("refWarn11")) $("refWarn11").textContent = e.message;
  }
}
function collides11(e) {
  const [x, y, z] = e.pos,
    [, w, h] = types11()[e.type],
    low = [x - w / 2, y, z - w / 2],
    high = [x + w / 2, y + h, z + w / 2],
    hits = [];
  if (e.pos.some((v, i) => v < 0 || v >= world.size[i]))
    return ["Pies fuera del espacio"];
  if (low.some((v) => v < 0) || high.some((v, i) => v > world.size[i]))
    hits.push("Sobresale del volumen");
  for (let j = Math.floor(low[1]); j < high[1]; j++)
    for (let i = Math.floor(low[0]); i < high[0]; i++)
      for (let k = Math.floor(low[2]); k < high[2]; k++) {
        const n = world.palette[world.grid[index(i, j, k)]]?.Name;
        if (
          n &&
          !isAir(n) &&
          !/water|_rail|:rail|bubble_column/.test(n) &&
          !hits.includes(label(n))
        )
          hits.push(label(n));
      }
  for (const r of world.farm?.entities || []) {
    if (r.id === e.id) continue;
    const [, W, H] = types11()[r.type];
    if (
      Math.abs(x - r.pos[0]) < (w + W) / 2 &&
      Math.abs(z - r.pos[2]) < (w + W) / 2 &&
      y + h > r.pos[1] &&
      y < r.pos[1] + H
    )
      hits.push(r.id);
  }
  return hits;
}
function names11(e) {
  return (
    types11()[e.type][0] +
    " · " +
    e.pos.map((n) => +n.toFixed(3)).join(" / ") +
    " · " +
    e.yaw +
    "°"
  );
}
function farmGuide11() {
  const list = refs11(),
    f = world.farm || blankFarm11();
  return {
    name: project.name,
    variant: project.variants[project.active].name,
    construction: mode === "guide" ? guideBuilding09?.name || null : null,
    origin: world.min,
    size: world.size,
    local:
      "X este, Y arriba, Z sur. Pies. 0° sur, 90° oeste, 180° norte, 270° este.",
    farm: { ...f, entities: list },
    layers: [...new Set(list.map((e) => Math.floor(e.pos[1])))]
      .sort((a, b) => a - b)
      .map((y) => ({
        y,
        worldY: y + world.min[1],
        references: list
          .filter((e) => Math.floor(e.pos[1]) === y)
          .map((e) => ({ id: e.id, world: add(e.pos, world.min) })),
      })),
  };
}
function showFarmGuide11(host) {
  const f = world.farm || blankFarm11(),
    list = refs11(),
    here = mode === "guide" ? list.filter(visibleRef11) : list;
  const count = here.filter((e) => e.type !== "afk").length;
  host.innerHTML = `<div><strong class="count11">${count}</strong> referencias · ${here.length - count} AFK ${mode === "guide" ? " · Y " + layer : ""}</div>
 <small>Posición local de los pies · giro desde el sur</small>
 <div id="farmSteps11">${here.map((e) => `<div class="refStep11">${thumb11(e.type)}<div><b>${esc(names11(e))}</b><small>${esc(e.id)} · mundo ${add(e.pos, world.min).join(", ")}</small>${esc(e.note || "")}</div></div>`).join("") || "<small>Sin referencias en esta vista</small>"}</div>
 <button id="sidecar11">Descargar guía · todas las capas</button>
 <small>El .litematic lleva los bloques. Guarda el proyecto para editar las referencias.</small>
 ${mode === "guide" && list.length ? '<label>Ir a la capa de una referencia<select id="jump11"><option value="">Elegir…</option>' + list.map((e) => '<option value="' + Math.floor(e.pos[1]) + '">' + esc(e.id) + " · Y " + Math.floor(e.pos[1]) + "</option>").join("") + "</select></label>" : ""}
 ${[
   ["steps", "Puesta en marcha"],
   ["conditions", "Condiciones y pruebas"],
 ]
   .map(
     ([key, title]) =>
       `<h4>${title}</h4>${mode === "edit" ? `<textarea id="${key}11" rows="3" placeholder="Una indicación por línea">${esc((f[key] || []).join("\n"))}</textarea>` : "<ol>" + (f[key] || []).map((t) => "<li>" + esc(t) + "</li>").join("") + "</ol>"}`,
   )
   .join("")}
 ${mode === "edit" ? '<button id="saveNotes11" class="primary">Guardar instrucciones</button>' : ""}`;
  $("sidecar11").onclick = () =>
    downloadBlob(
      "Guia_Granjas.json",
      JSON.stringify(farmGuide11(), null, 2),
      "application/json",
    );
  if ($("jump11"))
    $("jump11").onchange = (e) => {
      if (e.target.value !== "") changeLayer(+e.target.value);
    };
  if ($("saveNotes11"))
    $("saveNotes11").onclick = () =>
      safety11(() => {
        if (massPreview05 || stroke08 || editing)
          throw Error("Termina la edición primero");
        let next = structuredClone(world.farm || blankFarm11());
        for (const k of ["steps", "conditions"])
          next[k] = $(k + "11")
            .value.split("\n")
            .map((s) => s.trim())
            .filter(Boolean);
        commitFarm11(validateFarm11(next, world.size));
        notice("Guía guardada");
      });
}
function showEntities11(host) {
  const v = farmView11,
    list = refs11(),
    selected = list.find((e) => e.id === v.selected),
    edit = mode === "edit";
  const type = selected?.type || v.type,
    [title, w, h] = types11()[type],
    p =
      v.armed?.pos ||
      selected?.pos ||
      world.size.map((n, k) => (k === 1 ? 0 : Math.floor(n / 2) + 0.5));
  const picker = `<div class="farmPalette11">${Object.entries(types11())
    .map(
      ([k, [name]]) =>
        `<button data-ref11="${k}" title="${esc(name)}" class="${k === type ? "active" : ""}">${thumb11(k)}${esc(name)}</button>`,
    )
    .join("")}</div>`;
  host.innerHTML = `<div class="row"><label><input type="checkbox" id="models11" ${v.models ? "checked" : ""}> Modelos</label><label><input type="checkbox" id="hit11" ${v.hit ? "checked" : ""}> Espacio ocupado</label></div>
 <select id="listRef11" aria-label="Referencia"><option value="">${edit ? "＋ Nueva referencia" : "Capa actual"} · ${list.length} en el plano</option>${list
   .filter((e) => edit || visibleRef11(e))
   .map(
     (e) =>
       `<option value="${e.id}" ${e === selected ? "selected" : ""}>${esc(names11(e) + " · " + e.id)}</option>`,
   )
   .join("")}</select>
 ${
   edit
     ? `${selected ? "" : picker}
 <div class="refInfo11"><b>${esc(title)}</b><small>${w} × ${h} bloques · ${type === "afk" ? "observador" : "referencia estática"}</small></div>
 <div class="row"><button id="arm11" class="primary">${v.armed ? "Cancelar acción" : selected ? "Mover en 3D" : "Colocar en 3D"}</button><button id="pick11">Seleccionar en 3D</button></div>
 <small>${v.armed ? "Haz clic en el visor. Esc cancela." : "Ajusta los pies en coordenadas locales. Sur 0°, oeste 90°, norte 180°, este 270°."}</small>
 <div class="axes11">${[...p, v.armed?.yaw ?? selected?.yaw ?? 0].map((n, i) => `<label>${["X", "Y", "Z", "Giro °"][i]}<input type="number" id="coord${i}ref11" value="${n}" step="${i === 3 ? 15 : 0.125}"></label>`).join("")}</div>
 <input id="noteRef11" maxlength="320" placeholder="Indicación para el montaje" aria-label="Instrucción">
 <div class="row"><button class="primary" id="saveRef11">${selected ? "Aplicar" : "Añadir aquí"}</button><button id="turnRef11">↻ 90°</button>${selected ? '<button id="dupRef11">Duplicar</button><button id="removeRef11">Eliminar</button>' : ""}</div><small id="refWarn11" role="status"></small>`
     : "<small>Vuelve a Diseño para editar. Consulta Guía para ver posiciones e instrucciones.</small>"
 }`;
  $("models11").onchange = (e) => {
    v.models = e.target.checked;
    redraw = true;
  };
  $("hit11").onchange = (e) => {
    v.hit = e.target.checked;
    redraw = true;
  };
  $("listRef11").onchange = (e) => {
    v.selected = e.target.value || null;
    v.armed = null;
    syncFarm11();
    redraw = true;
  };
  if (!edit) return;
  $("noteRef11").value = v.armed?.note ?? selected?.note ?? "";
  for (const b of host.querySelectorAll("[data-ref11]"))
    b.onclick = () => {
      v.type = b.dataset.ref11;
      v.armed = null;
      syncFarm11();
    };
  function read() {
    const a = [0, 1, 2, 3].map((i) => $("coord" + i + "ref11").valueAsNumber);
    return {
      id: selected?.id || "r" + uid(),
      type,
      pos: a.slice(0, 3),
      yaw: a[3],
      note: $("noteRef11").value.trim(),
    };
  }
  function warn() {
    const e = read(),
      hits = e.pos.every(Number.isFinite)
        ? collides11(e)
        : ["Falta una coordenada"];
    $("refWarn11").textContent = hits.length
      ? "Posible solapamiento · " +
        hits.slice(0, 5).join(", ") +
        ". Puedes conservarlo."
      : "";
  }
  host
    .querySelectorAll('input[type="number"]')
    .forEach((el) => (el.oninput = warn));
  warn();
  $("arm11").onclick = () => {
    v.armed = v.armed ? null : read();
    syncFarm11();
  };
  $("pick11").onclick = () => {
    v.armed = "select";
    v.models = true;
    syncFarm11();
    redraw = true;
  };
  $("saveRef11").onclick = () => safety11(() => writeRef11(read()));
  $("turnRef11").onclick = () =>
    safety11(() => {
      const e = read();
      e.yaw = (e.yaw + 90) % 360;
      if (selected) writeRef11(e);
      else $("coord3ref11").value = e.yaw;
    });
  if (selected) {
    $("dupRef11").onclick = () =>
      safety11(() => {
        const e = read();
        e.id = "r" + uid();
        e.pos[0] += e.pos[0] + 1 < world.size[0] ? 1 : e.pos[0] >= 1 ? -1 : 0;
        writeRef11(e);
      });
    $("removeRef11").onclick = () => safety11(() => writeRef11(selected, true));
  }
}
function showWater11(host) {
  let v = farmView11;
  host.innerHTML = `<div class="row"><label><input type="checkbox" id="waterShow11" ${v.water ? "checked" : ""}> Mostrar flujo</label><label><input type="checkbox" id="arrows11" ${v.arrows ? "checked" : ""}> Direcciones</label></div>
 <label><input type="checkbox" id="renew11" ${v.convert === false ? "" : "checked"}> Conversión de fuentes</label>
 <div class="row"><button class="primary" id="waterRun11">Calcular agua</button><button id="waterStop11">Cancelar</button></div>
 <div id="waterInfo11" role="status"></div><div class="keyWater11"><span>Fuente</span><span>Flujo</span><span>Renovada</span><span>Descenso</span></div>
 <small>Usa el catálogo para colocar fuentes. Se calcula el proyecto entero y se muestra el resultado en las capas visibles. Recalcula tras editar.</small>
 <details><summary>Alcance y límites</summary><p>Estimación sobre la geometría actual. Hasta siete pasos horizontales, caídas y búsqueda local de desniveles. Los conductos, huecos parciales, flujos enfrentados y bloques con agua pueden diferir del juego. Verifica el recorrido en Java 26.4.</p><p>Los bloques de agua que ya existían se conservan. El cálculo nunca modifica el inventario, el proyecto o el .litematic.</p></details>`;
  $("waterRun11").onclick = startWater11;
  $("waterStop11").onclick = stopWater11;
  $("waterShow11").onchange = (e) => {
    v.water = e.target.checked;
    redraw = true;
  };
  $("arrows11").onchange = (e) => {
    v.arrows = e.target.checked;
    redraw = true;
  };
  $("renew11").onchange = (e) => {
    v.convert = e.target.checked;
    staleWater11();
  };
  syncWater11();
}
function syncFarm11() {
  const v = farmView11;
  if (!v.active || !world) return;
  let scroll = farmHost11.scrollTop;
  farmHost11.innerHTML = `<div class="refTabs11">${[
    ["entities", "Entidades"],
    ["water", "Agua"],
    ["guide", "Guía"],
  ]
    .map(
      ([k, n]) =>
        `<button data-farm11="${k}" class="${k === v.tab ? "active" : ""}">${n}</button>`,
    )
    .join(
      "",
    )}</div><div id="refBody11"></div><button id="farmAI11">Instrucciones para IA · Granjas</button>`;
  for (let b of farmHost11.querySelectorAll("[data-farm11]"))
    b.onclick = () => {
      v.tab = b.dataset.farm11;
      v.armed = null;
      farmHost11.scrollTop = 0;
      syncFarm11();
    };
  ({ entities: showEntities11, water: showWater11, guide: showFarmGuide11 })[
    v.tab
  ]($("refBody11"));
  $("farmAI11").onclick = () => {
    v.armed = null;
    hub100();
    document.querySelector('#assistant100 [data-tab="farm"]').click();
  };
  farmHost11.scrollTop = scroll;
}
function toggleFarm11(open) {
  const v = farmView11;
  v.active = open;
  v.armed = null;
  v.selected = null;
  farmBtn11.classList.toggle("active", open);
  farmBtn11.setAttribute("aria-expanded", String(open));
  if (open) {
    farmPanel11.open11();
    v.tab = mode === "guide" ? "guide" : "entities";
    farmHost11.scrollTop = 0;
    syncFarm11();
  } else {
    farmPanel11.hidden = true;
    stopWater11();
    flowResult11 = null;
    flowMessage11 = "";
    resetFarmBuffers11();
  }
  redraw = true;
}
farmBtn11.onclick = () => toggleFarm11(!farmView11.active);
farmPanel11.querySelector("button").onclick = () => toggleFarm11(false);
window.addEventListener(
  "pointerdown",
  (e) => {
    const v = farmView11;
    if (
      !v.active ||
      !v.armed ||
      e.target !== canvas ||
      mode !== "edit" ||
      e.button !== 0 ||
      spaceHeld ||
      e.ctrlKey ||
      e.altKey ||
      e.shiftKey
    )
      return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (v.armed === "select") {
      const r = canvas.getBoundingClientRect(),
        mx = e.clientX - r.left,
        my = e.clientY - r.top;
      let near = Infinity;
      v.selected = null;
      for (const e of refs11().filter(visibleRef11)) {
        const [, w, h] = types11()[e.type],
          ps = dirs
            .flatMap((f) =>
              points(f, [-w / 2, 0, -w / 2], [w / 2, h, w / 2]).map((p) =>
                projectPoint(add(e.pos, p)),
              ),
            )
            .filter(Boolean);
        const inside = [mx, my].every(
          (m, k) =>
            m >= Math.min(...ps.map((p) => p[k])) - 3 &&
            m <= Math.max(...ps.map((p) => p[k])) + 3,
        );
        const d = dot(sub(e.pos, basis().e), basis().f);
        if (inside && d < near) {
          v.selected = e.id;
          near = d;
        }
      }
      if (!v.selected) notice("No se encontró una referencia en ese punto");
      v.armed = null;
      syncFarm11();
      redraw = true;
    } else {
      let p = pick(e)?.place;
      if (!p)
        return notice(
          "Elige la cara de un bloque con espacio libre o la base del proyecto.",
        );
      safety11(() =>
        writeRef11({
          ...v.armed,
          pos: add(p, [0.5, 0, 0.5]),
          yaw: $("coord3ref11").valueAsNumber,
          note: $("noteRef11").value.trim(),
        }),
      );
    }
  },
  true,
);
window.addEventListener(
  "keydown",
  (e) => {
    if (e.key === "Escape" && farmView11.armed) {
      e.stopImmediatePropagation();
      farmView11.armed = null;
      syncFarm11();
    }
  },
  true,
);
const oldFarmMode11 = setMode;
setMode = function (m) {
  oldFarmMode11(m);
  if (m !== "guide") closeLayer11();
  if (farmView11.active) {
    farmView11.armed = null;
    farmView11.tab = m === "guide" ? "guide" : "entities";
    syncFarm11();
  }
};
const oldHome11 = showHome;
showHome = function (...args) {
  if (farmView11.active) toggleFarm11(false);
  closeLayer11();
  return oldHome11(...args);
};
const oldTool11 = setTool;
setTool = function (...args) {
  if (farmView11.armed) {
    farmView11.armed = null;
    syncFarm11();
  }
  return oldTool11(...args);
};
