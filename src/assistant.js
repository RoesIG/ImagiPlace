"use strict";
const changeType100 = ([, , , a, b]) =>
  isAir(a.Name) ? 0 : isAir(b.Name) ? 2 : 1;
const diffLabels100 = ["Añadidos", "Reemplazados", "Eliminados"],
  inks100 = ["#20c6ac", "#ffc35b", "#ff7581"];
function summary100(changes) {
  let counts = [0, 0, 0];
  for (let c of changes) counts[changeType100(c)]++;
  return counts;
}
// Bounded isometric and plan projections. This canvas never takes over the editor's GL or its state.
function preview100(host, w, changes) {
  const [W, H, D] = w.size,
    counts = changes ? summary100(changes) : [],
    all = changes?.length ?? w.total;
  host.classList.add("preview100");
  host.innerHTML = `<div class="row"><button data-view="0">3D</button><button data-view="1">Plano</button><button data-turn title="Girar 90 grados">↻ Girar</button><select aria-label="Capa de la vista previa"><option value="-1">Todas las capas</option></select>${changes ? ' <select aria-label="Filtrar cambios"><option value="-1">Diferencias</option>' + counts.map((n, i) => '<option value="' + i + '">' + diffLabels100[i] + " · " + fmt(n) + "</option>").join("") + '<option value="3">Antes</option><option value="4">Después</option></select>' : ""}</div><canvas width="920" height="392"></canvas><small></small><div class="row">${counts.map((n, i) => '<span style="color:' + inks100[i] + '">● ' + diffLabels100[i] + " " + fmt(n) + "</span>").join("")}</div>`;
  const cv = host.querySelector("canvas"),
    ctx = cv.getContext("2d"),
    [layer, filter] = host.querySelectorAll("select"),
    labelEl = host.querySelector("small");
  if (H <= 2048) {
    for (let y = 0; y < H; y++) layer.add(new Option("Y " + y, y));
  } else {
    const entry = document.createElement("input");
    entry.type = "number";
    entry.min = -1;
    entry.max = H - 1;
    entry.placeholder = "Y · −1 todas";
    layer.replaceWith(entry);
    entry.oninput = () => {
      layer.add(new Option("Y", entry.value));
      layer.value = entry.value;
      draw();
    };
  }
  let angle = 0,
    top = false,
    redrawId,
    materials = new Map();
  const ink = (n) => {
    if (!materials.has(n)) {
      let shade = /quartz|white|snow/.test(n)
        ? "#e8e3d7"
        : /leaf|leaves|grass/.test(n)
          ? "#609b5d"
          : /glass|water/.test(n)
            ? "#70c2dc"
            : /log|oak|wood/.test(n)
              ? "#aa7b52"
              : /deepslate|black/.test(n)
                ? "#595b67"
                : /lantern|light|gold/.test(n)
                  ? "#ffcc7d"
                  : "#9da7ae";
      let src = window.IMAGIPLACE_THUMBS095?.icons[n];
      if (src && materials.size < 80) {
        let im = new Image();
        im.onload = () => {
          if (!cv.isConnected) return;
          const t = document.createElement("canvas");
          t.width = t.height = 4;
          let c = t.getContext("2d");
          c.drawImage(im, 0, 0, 4, 4);
          let p = c.getImageData(1, 1, 1, 1).data;
          if (p[3]) materials.set(n, "rgb(" + [p[0], p[1], p[2]] + ")");
          cancelAnimationFrame(redrawId);
          redrawId = requestAnimationFrame(draw);
        };
        im.src = src;
      }
      materials.set(n, shade);
    }
    return materials.get(n);
  };
  function draw() {
    const y = Number(layer.value || 0),
      pick = filter ? +filter.value : -1,
      points = [],
      cap = 15000;
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity,
      seen = 0;
    function addPoint(x, b, z, n, color) {
      const [u, , v] = top
        ? [x, b, z]
        : turnPoint100([x, b, z], { size: w.size, turn: angle });
      const X = top ? u : (u - v) * 0.866,
        Y = top ? v : (u + v) * 0.5 - b;
      minX = Math.min(minX, X);
      minY = Math.min(minY, Y);
      maxX = Math.max(maxX, X);
      maxY = Math.max(maxY, Y);
      let j = seen++;
      if (j >= cap) {
        j = (((Math.imul(j + 13, 2654435761) >>> 0) / 4294967296) * seen) | 0;
        if (j >= cap) return;
      }
      points[j] = [X, Y, top ? b : u + v + b, n, color];
    }
    if (changes) {
      for (let c of changes) {
        if (y !== -1 && c[1] !== y) continue;
        let kind = changeType100(c);
        if (pick >= 0 && pick < 3 && pick !== kind) continue;
        const st = c[pick === 3 ? 3 : 4];
        if (pick >= 3 && isAir(st.Name)) continue;
        addPoint(c[0], c[1], c[2], st.Name, pick >= 3 ? null : inks100[kind]);
      }
    } else
      for (
        let i = y < 0 ? 0 : y * W * D,
          end =
            y < 0 ? w.grid.length : Math.min(w.grid.length, (y + 1) * W * D);
        i < end;
        i++
      ) {
        let id = w.grid[i];
        if (!id || isAir(w.palette[id].Name)) continue;
        const x = i % W,
          b = Math.floor(i / (W * D)),
          z = Math.floor(i / W) % D;
        if (
          y < 0 &&
          x &&
          x + 1 < W &&
          z &&
          z + 1 < D &&
          b &&
          b + 1 < H &&
          w.grid[i - 1] &&
          w.grid[i + 1] &&
          w.grid[i - W] &&
          w.grid[i + W] &&
          w.grid[i - W * D] &&
          w.grid[i + W * D]
        )
          continue;
        addPoint(x, b, z, w.palette[id].Name, null);
      }
    const markers = [];
    if (w.farm) {
      for (const [from, to] of farmDelta11(
        changes ? world?.farm : null,
        w.farm,
      )) {
        if (pick >= 0 && pick < 3 && pick !== (from ? (to ? 1 : 2) : 0))
          continue;
        const ref = pick === 3 ? from : pick === 4 ? to : to || from;
        if (!ref || (y !== -1 && Math.floor(ref.pos[1]) !== y)) continue;
        const [x, b, z] = ref.pos,
          [u, , v] = top
            ? [x - 0.5, b, z - 0.5]
            : turnPoint100([x - 0.5, b, z - 0.5], {
                size: w.size,
                turn: angle,
              });
        const X = top ? u : (u - v) * 0.866,
          Y = top ? v : (u + v) * 0.5 - b;
        minX = Math.min(X, minX);
        minY = Math.min(Y, minY);
        maxX = Math.max(X, maxX);
        maxY = Math.max(Y, maxY);
        markers.push([X, Y, to ? (from ? "#ffca65" : "#42ead4") : "#ff715f"]);
      }
    }
    ctx.clearRect(0, 0, 920, 392);
    labelEl.textContent =
      (top
        ? "Norte arriba · Este a la derecha"
        : "Vista por bloques · " + angle * 90 + "°") +
      " · " +
      (seen > cap
        ? "Muestra de " + fmt(cap) + " de " + fmt(seen)
        : seen
          ? fmt(seen) + " visibles"
          : "Sin bloques en esta vista") +
      (changes && pick >= 3 ? " · Solo posiciones modificadas" : "");
    const s = Math.min(860 / (maxX - minX + 2), 342 / (maxY - minY + 2));
    points.sort((a, b) => a[2] - b[2]);
    for (let [u, v, , n, color] of points) {
      const x = 460 + (u - (minX + maxX) / 2) * s,
        z = 196 + (v - (minY + maxY) / 2) * s;
      ctx.fillStyle = color || ink(n);
      if (top) {
        ctx.fillRect(x - s / 2, z - s / 2, s + 0.3, s + 0.3);
        continue;
      }
      const h = s * 0.5,
        r = s * 0.867;
      function face(...p) {
        ctx.beginPath();
        for (let i = 0; i < p.length; i += 2)
          ctx.lineTo(x + p[i], z + p[i + 1]);
        ctx.closePath();
        ctx.fill();
      }
      face(0, -s, r, -h, r, h, 0, s, -r, h, -r, -h);
      ctx.fillStyle = "#0003";
      face(0, 0, 0, s, -r, h, -r, -h);
      ctx.fillStyle = "#0006";
      face(0, 0, r, -h, r, h, 0, s);
    }
    for (const [u, v, color] of markers) {
      const x = 460 + (u - (minX + maxX) / 2) * s,
        z = 196 + (v - (minY + maxY) / 2) * s;
      ctx.fillStyle = color;
      ctx.strokeStyle = "#11211f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, z, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (markers.length)
      labelEl.textContent +=
        " · " + markers.length + " referencias (verde +, ámbar cambio, rojo −)";
  }
  layer.onchange = draw;
  if (filter) filter.onchange = draw;
  for (let b of host.querySelectorAll("[data-view]"))
    b.onclick = () => {
      top = b.dataset.view === "1";
      draw();
    };
  host.querySelector("[data-turn]").onclick = () => {
    angle = (angle + 1) % 4;
    top = false;
    draw();
  };
  draw();
}
function active100() {
  return !!project && !!world && !$("studio").hidden;
}
function correction100() {
  return (
    active100() &&
    !project.original &&
    !world.protected?.length &&
    !buildings09().length &&
    !recordingBuilding09 &&
    !project.pieceWorkshop
  );
}
function authFor100(doc, allow) {
  if (!active100())
    throw Error(
      "Es un parche. Abre su proyecto en Diseño y vuelve a importarlo desde IA.",
    );
  if (recordingBuilding09)
    throw Error("Finaliza el registro de construcción antes de importar.");
  const saved = project.variants[project.active].aiAuthorization;
  let a = saved ? activeAuthorization09() : null;
  if (doc.version === 1 && doc.contextId === undefined) {
    if (!allow)
      throw Error(
        "El parche antiguo no identifica su proyecto. Comprueba el alcance y confirma que es para esta variante.",
      );
    if (!a && (selection || blockSelection08())) a = makeAuthorization09();
  }
  validateScope100(a, doc, world, project.id, project.active);
  return a;
}
let job100 = null;
function cancel100() {
  job100?.abort();
  job100 = null;
}
$("dialog").addEventListener("close", cancel100);
function hub100(openText = false) {
  cancel100();
  closeMenu093();
  const inside = active100();
  dialog(
    "Inteligencia artificial",
    `<section id="assistant100">
 <div id="drop100"><h3>Importar o pegar JSON</h3><p>${inside ? "Revisa un parche para la variante activa." : "Arrastra un diseño .json o .txt para revisarlo antes de guardar."}</p>
 <div class="row"><button class="primary" id="open100">Abrir archivo</button><button id="paste100">Pegar JSON</button>${inside ? '<button id="scope100">Opciones técnicas</button>' : ""}</div></div>
 <section id="validator100" hidden><label class="field">Respuesta de tu IA<textarea id="aiText" placeholder="Pega aquí un único JSON completo" spellcheck="false"></textarea></label>
 ${inside ? '<label id="legacy100" hidden><input type="checkbox" id="allow100"> Autorizo este parche v1 sin identificador en el alcance indicado</label><p id="bound100"></p>' : ""}
 <div class="row"><button class="primary" id="validate100">Validar y previsualizar</button><button id="abort100" hidden>Cancelar</button><small id="result100" role="status"></small></div>
 <section id="issues100" hidden></section><section id="review100"></section></section>
 <div id="prepare100"><div class="row tabs100"><button data-tab="basic">Básica</button><button data-tab="advanced">Avanzada</button><button data-tab="farm">Granjas</button></div>
 <h3>Prepara tu encargo</h3><label class="field"><span id="ask100"></span><textarea id="brief100" placeholder="Una torre de cuarzo con escalera interior y entrada al norte."></textarea></label>
 <div class="cols100"><label class="field">Dimensiones<input id="size100" placeholder="Ancho × alto × largo"></label><label class="field">Materiales<input id="palette100" placeholder="Bloques preferidos"></label></div>
 <details><summary>Estilo, accesos y terreno</summary><div class="cols100"><label class="field">Estilo y detalle<input id="detail100"></label><label class="field">Base y entradas<input id="entry100"></label><label class="field">Simetría y orientación<input id="direction100"></label></div></details>
 <div class="row"><button id="prompt100" class="primary">Copiar instrucciones</button><button id="manual100">Descargar manual</button><button id="samples100">Ver ejemplos</button></div>
 <div id="examples100" hidden></div><details><summary>Instrucciones y archivos técnicos</summary><pre id="rules100"></pre><div class="row"><button id="schema100">Esquema JSON</button><button id="catalog100">Catálogo 26.4</button></div></details>
 <footer><div><b>Valida la respuesta</b><p>El análisis se hace en tu equipo. Tú eliges qué compartir con tu IA.</p></div><button id="check100">Abrir validador</button></footer></div></section>`,
  );
  const txt = $("aiText"),
    review = $("review100"),
    msg = $("result100"),
    issues = $("issues100");
  let tab = "basic";
  function showInput() {
    $("validator100").hidden = false;
    $("prepare100").hidden = true;
    txt.focus();
    txt.scrollIntoView({ block: "nearest" });
    if (!$("back100")) {
      let b = document.createElement("button");
      b.id = "back100";
      b.textContent = "Instrucciones";
      $("drop100").querySelector(".row").append(b);
      b.onclick = () => {
        reset();
        $("validator100").hidden = true;
        $("prepare100").hidden = false;
        b.remove();
      };
    }
  }
  function reset() {
    cancel100();
    review.replaceChildren();
    issues.hidden = true;
    msg.textContent = "";
    $("validate100").disabled = false;
    $("abort100").hidden = true;
    if (inside) {
      $("allow100").checked = false;
      $("legacy100").hidden = true;
      $("bound100").textContent = "";
      try {
        let d = parseAIDesign(txt.value);
        if (d.format === "imagiplace-patch") {
          $("legacy100").hidden = d.version !== 1 || d.contextId !== undefined;
          let a =
            project.variants[project.active].aiAuthorization ||
            (selection || blockSelection08() ? makeAuthorization09() : null);
          $("bound100").textContent =
            project.name +
            " · " +
            project.variants[project.active].name +
            " · " +
            (a && !a.readOnly
              ? a.bounds.map((x) => "[" + x + "]").join(" → ") +
                (a.exactRuns ? " · Selección exacta" : "")
              : "Sin autorización");
        }
      } catch {}
    }
  }
  txt.oninput = reset;
  function failure(e) {
    msg.textContent = "Validación detenida";
    issues.hidden = false;
    issues.innerHTML =
      '<p role="alert"></p><button>Copiar diagnóstico para mi IA</button>';
    issues.firstChild.textContent = e.message;
    issues.lastChild.onclick = () =>
      copy100(
        "Corrige únicamente el error de mi respuesta anterior. Conserva formato, versión, dimensiones, diseño y alcance. Devuelve un único JSON completo válido. Diagnóstico de ImagiPlace 1.1\n" +
          e.message,
      );
  }
  async function validate() {
    cancel100();
    let task = (job100 = new AbortController());
    issues.hidden = true;
    review.replaceChildren();
    $("validate100").disabled = true;
    $("abort100").hidden = false;
    msg.textContent = "Analizando…";
    try {
      const d = parseAIDesign(txt.value),
        patch = d?.format === "imagiplace-patch",
        a = patch ? authFor100(d, $("allow100")?.checked) : null;
      if (inside && !patch && (!correction100() || world.size.join()!==d.size?.join() || project.variants[project.active].aiAuthorization)) throw Error("Aquí se espera un imagiplace-patch con la autorización de esta variante. Para un diseño independiente usa Inicio.");
      const key = active100()
        ? [project.id, project.active, fingerprint100(world)].join("/")
        : null;
      const r = await runCompiler100(
        d,
        patch ? snapshot() : null,
        a,
        task.signal,
      );
      if (task.signal.aborted || !review.isConnected) return;
      msg.textContent =
        r.backend + (r.worker ? " · En segundo plano" : " · Local");
      const { changes, w, diagnosis, review: stats } = r,
        counts = changes ? summary100(changes) : null;
      let mats = new Map();
      if (changes)
        for (let c of changes) {
          let n = c[4].Name;
          if (!isAir(n)) mats.set(n, (mats.get(n) || 0) + 1);
        }
      else mats = w.counts;
      const warn = [
        ...diagnosis.out,
        ...diagnosis.examples,
        ...(stats.samples || []),
      ];
      review.innerHTML = `<h3>${esc(d.name)}</h3><p>${patch ? "Parche" : "Diseño"} v${d.version} · ${w.size.join(" × ")} · ${fmt(stats.ops)} operaciones · ${fmt(changes?.length ?? w.total)} ${patch ? "cambios" : "bloques"}</p><section id="projection100"></section>${farmReview11(patch ? world.farm : null, w.farm)}
 ${d.components?.length ? '<div class="row"><label>Módulo <select id="module100"><option value="">Proyecto</option>' + d.components.map((c) => "<option>" + esc(c.id) + "</option>").join("") + '</select></label><span id="moduleCount100"></span></div>' : ""}
 <details><summary>Materiales y revisión · ${fmt(mats.size)} tipos</summary><p>${fmt(stats.equal || 0)} escrituras sin cambio · ${fmt(stats.overlaps || 0)} sobrescrituras · ${fmt(stats.derived || 0)} ajustes de conexión</p>
 <p>${esc(
   [...mats]
     .sort((a, b) => b[1] - a[1])
     .map(([n, v]) => label(n) + " × " + fmt(v))
     .join(" · "),
 )}</p>
 <p>${esc(stats.sections.join(" · "))}</p><pre>${esc(
   changes
     ?.slice(0, 25)
     .map(
       ([x, y, z, b, n]) =>
         "[" + [x, y, z] + "] " + stateKey(b) + " → " + stateKey(n),
     )
     .join("\n") || "",
 )}</pre></details>
 <p>${esc(diagnosis.out.join(" "))}</p><div class="row"><button id="copyReview100">Copiar diagnóstico para mi IA</button><button id="return100">Volver al JSON</button></div>
 <details><summary>Ver comprobaciones de geometría</summary><pre>${esc(warn.join("\n"))}</pre><small>Son estimaciones de la estructura resultante. No simulan el juego.</small></details>
 ${patch && (counts[1] + counts[2] || farmDelta11(world.farm, w.farm).some(([a]) => a)) ? '<label><input type="checkbox" id="destructive100"> Autorizo reemplazar ' + fmt(counts[1]) + " y eliminar " + fmt(counts[2]) + " bloques y aplicar los cambios de referencias indicados en la nueva variante.</label>" : ""}
 <div class="row"><button id="accept100" class="primary">${patch ? "Crear variante y registro" : inside ? "Corregir en nueva variante" : "Crear proyecto"}</button><button id="cancelReview100">Descartar</button></div>`;
      preview100($("projection100"), w, changes);
      if ($("module100"))
        $("module100").onchange = async (e) => {
          let id = e.target.value,
            c = d.components.find((c) => c.id === id);
          $("accept100").disabled = !!c;
          if ($("correct100")) $("correct100").disabled = !!c;
          try {
            let m = c
              ? (
                  await runCompiler100(
                    {
                      ...d,
                      format: "imagiplace-design",
                      size: c.size,
                      operations: c.operations,
                    },
                    null,
                    null,
                    task.signal,
                  )
                ).w
              : w;
            if (task.signal.aborted || $("module100")?.value !== id) return;
            $("moduleCount100").textContent = c
              ? fmt(m.total) + " bloques"
              : "";
            preview100($("projection100"), m, c ? null : changes);
          } catch (err) {
            if (!task.signal.aborted) failure(err);
          }
        };
      $("copyReview100").onclick = () =>
        copy100(
          "Revisa mi " +
            d.format +
            " v" +
            d.version +
            " sin ampliar el alcance. Devuelve el JSON completo. " +
            (patch ? diagnosis.out.join(" ") : warn.join("\n")),
        );
      $("return100").onclick = () => {
        txt.focus();
        txt.scrollIntoView({ block: "nearest" });
      };
      $("cancelReview100").onclick = reset;
      async function commit(correct = false) {
        if ($("destructive100") && !$("destructive100").checked)
          return failure(
            Error("Confirma los reemplazos o eliminaciones de la variante."),
          );
        if (
          task.signal.aborted ||
          key !==
            (active100()
              ? [project.id, project.active, fingerprint100(world)].join("/")
              : null)
        )
          return failure(Error("Cambió el proyecto. Valida de nuevo."));
        if (recordingBuilding09)
          return failure(
            Error("Finaliza el registro activo antes de continuar."),
          );
        if (
          correct &&
          (!correction100() || w.size.join() !== world.size.join())
        )
          return failure(
            Error(
              "La corrección completa requiere las mismas dimensiones y un diseño sin protecciones, vínculos ni registros.",
            ),
          );
        if (correct && world.farm) {
          if (!w.farm) w.farm = structuredClone(world.farm);
          else if (
            !confirm(
              "La corrección completa usará la guía y las referencias del diseño revisado en una nueva variante. ¿Continuar?",
            )
          )
            return;
        }
        if (patch)
          try {
            authFor100(d, $("allow100")?.checked);
          } catch (e) {
            return failure(e);
          }
        let owner = active100() ? project : null;
        closeDialog();
        review.replaceChildren();
        await busy("Guardando diseño…", async () => {
          if (owner) await saveCurrent();
          try {
            if (!patch && !correct && !owner) {
              await createProject(d.name, w);
              return;
            }
            const base = owner.variants[owner.active];
            let v = {
              name: d.name,
              data: w,
              progress: [],
              buildings: patch
                ? [
                    ...structuredClone(base.buildings || []),
                    {
                      id: uid(),
                      name: d.name,
                      changes,
                      progress: [],
                      farmIds: farmDelta11(base.data.farm, w.farm).flatMap(
                        ([, b]) => (b ? [b.id] : []),
                      ),
                    },
                  ]
                : [],
            };
            if (patch) {
              const touched = new Set(changes.map((c) => c[1]));
              v.progress = (base.progress || []).filter((y) => !touched.has(y));
              v.done100 = structuredClone(base.done100 || {});
              v.size100 = base.size100?.slice();
              for (const [x, y, z] of changes) delete v.done100[index(x, y, z)];
            }
            const staged = {
              ...owner,
              active: owner.variants.length,
              variants: [...owner.variants, v],
            };
            await openProject(staged);
            notice("Variante guardada · " + d.name);
          } catch (e) {
            if (owner) await openProject(owner);
            else {
              project = null;
              world = null;
              showHome();
            }
            throw e;
          }
        });
      }
      $("accept100").onclick = () => commit(inside && !patch);
      if ($("correct100")) $("correct100").onclick = () => commit(true);
      review.scrollIntoView({ block: "start" });
    } catch (e) {
      if (!task.signal.aborted) failure(e);
    } finally {
      if (job100 === task) {
        $("validate100").disabled = false;
        $("abort100").hidden = true;
      }
    }
  }
  $("validate100").onclick = validate;
  $("abort100").onclick = reset;
  $("paste100").onclick = $("check100").onclick = showInput;
  $("open100").onclick = () => $("fileAI").click();
  async function loadFile(f) {
    showInput();
    reset();
    if (!f) return;
    if (f.size > 33554432) return failure(Error("El archivo supera 32 MiB"));
    try {
      txt.value = await f.text();
      if (!txt.isConnected) return;
      reset();
      await validate();
    } catch (e) {
      failure(e);
    }
  }
  $("fileAI").onchange = (e) => {
    let f = e.target.files[0];
    e.target.value = "";
    if (f) loadFile(f);
  };
  $("drop100").ondragover = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };
  $("drop100").ondrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    loadFile(e.dataTransfer.files[0]);
  };
  if (inside)
    $("scope100").onclick = () => {
      cancel100();
      aiContextDialog09();
      aiBack093();
    };
  if (inside) {
    prepareBrief12();
    if (openText) showInput();
    return;
  }
  function switchTab() {
    for (let b of document.querySelectorAll("[data-tab]"))
      if (b.closest("#assistant100")) {
        b.classList.toggle("active", b.dataset.tab === tab);
        b.onclick = () => {
          tab = b.dataset.tab;
          switchTab();
        };
      }
    $("ask100").textContent =
      tab === "basic"
        ? "Qué quieres construir"
        : tab === "advanced"
          ? "Componentes, estilo y nivel de detalle"
          : "Qué quieres añadir o corregir en este proyecto";
    if (tab === "farm")
      $("ask100").textContent =
        "Granja, versión, mecánica o tutorial para tu IA externa";
    $("brief100").placeholder =
      tab === "farm"
        ? "Granja de hierro. Indica cómo separar al zombi para que los aldeanos puedan dormir."
        : "Una torre de cuarzo con escalera interior y entrada al norte.";
    $("rules100").textContent = manual100(tab);
    $("examples100").hidden = true;
    $("size100").readOnly = tab === "patch";
    $("size100").value = tab === "patch" ? world.size.join(" × ") : "";
  }
  switchTab();
  $("prompt100").onclick = () => {
    const ask = $("brief100").value.trim();
    if (!ask) {
      $("brief100").focus();
      return notice("Escribe qué quieres construir", true);
    }
    const hints = ["size", "palette", "detail", "entry", "direction"]
      .map((k, i) =>
        $(k + "100").value
          ? [
              "Dimensiones",
              "Materiales",
              "Estilo",
              "Accesos y base",
              "Simetría",
            ][i] +
            " · " +
            $(k + "100").value
          : "",
      )
      .filter(Boolean);
    const keys = [
      ...(tab === "farm"
        ? [
            "water",
            "hopper",
            "red_bed",
            "chest",
            "oak_trapdoor",
            "oak_wall_sign",
            "campfire",
            "rail",
            "soul_sand",
            "magma_block",
          ].map((n) => "minecraft:" + n)
        : []),
      "minecraft:quartz_block",
      "minecraft:stone_bricks",
      "minecraft:quartz_stairs",
      "minecraft:quartz_slab",
      "minecraft:sea_lantern",
      "minecraft:oak_log",
      "minecraft:spruce_leaves",
      "minecraft:glass",
      ...[...catalog.keys()]
        .filter((n) =>
          $("palette100")
            .value.split(/[,;]/)
            .some((k) => k.trim().length > 2 && matches095(n, k.trim())),
        )
        .slice(0, 30),
    ];
    copy100(
      [
        ask,
        ...hints,
        manual100(tab),
        "Selección de catálogo · Consulta el archivo completo para otros bloques.",
        JSON.stringify(registry100(keys).blocks),
      ].join("\n"),
    );
  };
  $("schema100").onclick = () =>
    downloadBlob(
      "schema_v" + (tab === "basic" ? 1 : 2) + ".json",
      JSON.stringify(schema100(tab === "basic" ? 1 : 2), null, 2),
      "application/json",
    );
  $("catalog100").onclick = () =>
    downloadBlob(
      "catalogo.json",
      JSON.stringify(registry100()),
      "application/json",
    );
  $("manual100").onclick = () =>
    downloadBlob("ImagiPlace_" + tab + ".txt", manual100(tab), "text/plain");
  $("samples100").onclick = () => {
    let area = $("examples100");
    area.hidden = !area.hidden;
    area.replaceChildren();
    for (let doc of tab === "farm" ? farmExamples11() : library100) {
      let b = document.createElement("button");
      b.textContent = doc.name + " · v" + doc.version;
      b.onclick = () => {
        showInput();
        txt.value = JSON.stringify(doc, null, 2);
        reset();
        validate();
      };
      area.append(b);
    }
  };
  if (openText) showInput();
}
async function copy100(value) {
  try {
    const written = await copyText(value);
    notice(
      written
        ? "Copiado"
        : "Seleccioné el texto para que lo copies con Ctrl + C",
    );
  } catch {
    let field = document.createElement("textarea");
    field.value = value;
    $("dialogBody").append(field);
    field.select();
  }
}
aiHub093 = () => hub100();
aiImportDialog = fullCorrection092 = () => hub100(true);
for (let k of ["importAI", "learnAI", "aiContext", "correctAI092"])
  $(k).onclick = () => hub100();
