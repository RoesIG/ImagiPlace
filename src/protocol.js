// One versioned, bounded interchange. A v2 component has a local frame.
// Operations expand in declaration order. The same v1 compiler handles every terminal.
function turnPoint100(p, t) {
  let [x, y, z] = p,
    [w, h, d] = t.size;
  if (t.mirror === "x") x = w - 1 - x;
  if (t.mirror === "z") z = d - 1 - z;
  return [
    [x, y, z],
    [d - 1 - z, y, x],
    [w - 1 - x, y, d - 1 - z],
    [z, y, w - 1 - x],
  ][t.turn || 0];
}
function normalizeDesign100(doc, review) {
  const isObj = (o) => o !== null && typeof o === "object" && !Array.isArray(o);
  const req = (b, msg) => {
    if (!b) throw Error(msg);
  };
  const tuple = (p, key, low = 0) => {
    req(
      Array.isArray(p) &&
        p.length === 3 &&
        p.every((v) => Number.isSafeInteger(v) && v >= low && v <= 32000000),
      key + " requiere [X,Y,Z] enteros desde " + low,
    );
    return p;
  };
  const fields = (o, fields, path) => {
    for (const key of Object.keys(o))
      if (!fields.includes(key))
        throw Error(path + "." + key + " no está definido en esta versión");
  };
  req(
    isObj(doc) && [1, 2].includes(doc.version),
    "Se requiere un objeto de versión 1 o 2",
  );
  req(
    ["imagiplace-design", "imagiplace-patch"].includes(doc.format),
    "Usa imagiplace-design o imagiplace-patch. El contexto es de lectura.",
  );
  req(
    typeof doc.name === "string" && doc.name.trim() && doc.name.length <= 240,
    "name requiere de 1 a 240 caracteres",
  );
  const v2 = doc.version === 2;
  fields(
    doc,
    [
      "version",
      "name",
      "format",
      "size",
      "operations",
      "contextId",
      ...(v2 ? ["components", "farm"] : []),
    ],
    "$",
  );
  if (doc.format === "imagiplace-patch" && v2)
    req(doc.contextId !== undefined, "Falta contextId de autorización");
  if (doc.contextId !== undefined)
    req(
      typeof doc.contextId === "string" &&
        doc.contextId.length > 0 &&
        doc.contextId.length < 256,
      "contextId inválido",
    );
  tuple(doc.size, "size", 1);
  const limit = doc.format === "imagiplace-design" ? 12000000 : 32000000;
  req(
    doc.size.reduce((a, b) => a * b, 1) <= limit &&
      (!Kernel.wasm || Kernel.wasm.volume(...doc.size, limit)),
    "Volumen fuera de límite · máximo " + limit + " celdas",
  );
  const defs = new Map(),
    out = [],
    all = doc.components ?? [];
  req(
    Array.isArray(all) && all.length <= 256,
    "components debe ser una lista de hasta 256 módulos",
  );
  if (v2 && doc.components === null)
    throw Error("components requiere una lista");
  for (const def of all) {
    req(
      isObj(def) &&
        typeof def.id === "string" &&
        /^[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(def.id),
      "Identificador de componente inválido",
    );
    fields(def, ["id", "size", "operations"], "components." + def.id);
    req(!defs.has(def.id), "Componente duplicado " + def.id);
    tuple(def.size, def.id + ".size", 1);
    defs.set(def.id, def);
  }
  const known = ["set", "fill", "erase", "line", "shape"];
  let work = 0;
  const seen = new Set(),
    visiting = new Set();
  function validate(o, path) {
    req(
      Array.isArray(o.operations) &&
        (o.operations.length > 0 ||
          (o === doc && v2 && doc.farm && doc.format === "imagiplace-patch")) &&
        o.operations.length <= 50000,
      path + ".operations debe contener entre 1 y 50000 operaciones",
    );
    for (let n = 0; n < o.operations.length; n++) {
      const op = o.operations[n],
        where = path + ".operations[" + n + "] · operación " + (n + 1);
      req(isObj(op), where + " inválida");
      const loc = (p, key) => {
        tuple(p, where + "." + key);
        req(
          p.every((v, i) => v < o.size[i]),
          where +
            "." +
            key +
            " [" +
            p +
            "] fuera de límites " +
            o.size.join(" × "),
        );
      };
      if (v2 && op.op === "use") {
        fields(
          op,
          ["op", "component", "at", "turn", "mirror", "count", "step", "phase"],
          where,
        );
        req(
          defs.has(op.component),
          where + " componente desconocido " + op.component,
        );
        if ("turn" in op)
          req(
            [0, 1, 2, 3].includes(op.turn),
            where + " turn son cuartos de vuelta de 0 a 3",
          );
        if ("mirror" in op)
          req(["x", "z"].includes(op.mirror), where + " mirror debe ser x o z");
        if ("count" in op)
          req(
            Number.isInteger(op.count) && op.count >= 1 && op.count <= 1024,
            where + " count debe ser 1–1024",
          );
        if (op.count > 1 || "step" in op)
          tuple(op.step, where + ".step", -32000000);
        loc(op.at, "at");
        const sz = defs.get(op.component).size;
        for (const j of [0, (op.count || 1) - 1]) {
          let start = op.at.map((v, i) => v + j * (op.step?.[i] || 0));
          loc(start, "at");
          loc(
            start.map((v, i) => v + sz[i !== 1 && op.turn % 2 ? 2 - i : i] - 1),
            "extremo",
          );
        }
      } else {
        req(
          known.includes(op.op),
          where + " operación desconocida " + String(op.op),
        );
        let range = ["line", "fill", "erase"].includes(op.op);
        fields(
          op,
          [
            "op",
            ...(v2 ? ["phase"] : []),
            ...(range ? ["from", "to"] : ["at"]),
            ...(op.op === "erase" ? [] : ["block", "properties"]),
            ...(op.op === "shape"
              ? ["shape", "size", "hollow", "thickness"]
              : []),
          ],
          where,
        );
        if (range) {
          loc(op.from, "from");
          loc(op.to, "to");
        } else loc(op.at, "at");
        if (op.op === "shape") {
          tuple(op.size, where + ".size", 1);
          loc(
            op.at.map((v, i) => v + op.size[i] - 1),
            "extremo",
          );
          req(
            [
              "box",
              "circle",
              "ring",
              "cylinder",
              "sphere",
              "dome",
              "pyramid",
              "arch",
            ].includes(op.shape),
            where + " forma no disponible",
          );
          if ("hollow" in op)
            req(
              typeof op.hollow === "boolean",
              where + " hollow debe ser booleano",
            );
          if ("thickness" in op)
            req(
              Number.isSafeInteger(op.thickness) &&
                op.thickness > 0 &&
                op.thickness <= 1000000,
              where + " thickness requiere entero positivo",
            );
        }
        if (op.op !== "erase") {
          req(
            typeof op.block === "string" && catalog.has(op.block),
            where +
              " · bloque desconocido " +
              op.block +
              " en [" +
              (op.at || op.from) +
              "]",
          );
          if ("properties" in op) {
            req(isObj(op.properties), where + " properties requiere objeto");
            const opts = catalog.get(op.block);
            for (const [key, val] of Object.entries(op.properties))
              req(
                Object.hasOwn(opts, key) &&
                  ["number", "boolean", "string"].includes(typeof val) &&
                  opts[key].includes(String(val)),
                where +
                  ".properties." +
                  key +
                  " en [" +
                  (op.at || op.from) +
                  "] · " +
                  op.block +
                  " · " +
                  String(val) +
                  " · " +
                  (Object.hasOwn(opts, key)
                    ? "Valores admitidos " + opts[key].join(", ")
                    : "Propiedades disponibles " +
                      (Object.keys(opts).join(", ") || "ninguna")),
              );
          }
        }
      }
      if ("phase" in op)
        req(
          typeof op.phase === "string" && op.phase.length <= 80,
          where + " phase debe ser texto de hasta 80 caracteres",
        );
    }
  }
  validate(doc, "$");
  for (const [name, obj] of defs) validate(obj, "components." + name);
  function visit(k, depth) {
    req(depth <= 16, "Profundidad máxima de 16 módulos");
    req(!visiting.has(k), "Ciclo de componentes en " + k);
    if (seen.has(k)) return;
    visiting.add(k);
    for (let op of defs.get(k).operations)
      if (op.op === "use") visit(op.component, depth + 1);
    visiting.delete(k);
    seen.add(k);
  }
  for (const k of defs.keys()) visit(k, 1);
  function expand(obj, frames, via, phase) {
    req(frames.length <= 16, "Módulos demasiado profundos");
    const point = (p) =>
      frames.reduce((q, t) => add(turnPoint100(q, t), t.at), p);
    for (let [n, op] of obj.operations.entries()) {
      if (++work > 100000 || out.length >= 50000)
        throw Error(
          "Expansión demasiado grande. Divide el diseño en componentes independientes.",
        );
      if (op.op === "use") {
        const child = defs.get(op.component);
        for (let j = 0; j < (op.count || 1); j++) {
          const at = op.at.map((v, i) => v + j * (op.step?.[i] || 0));
          expand(
            child,
            [
              { size: child.size, at, turn: op.turn || 0, mirror: op.mirror },
              ...frames,
            ],
            via + "/" + op.component + "[" + j + "]",
            op.phase || phase,
          );
        }
      } else {
        let next = { ...op },
          source = via + ".operations[" + n + "]";
        if (v2) {
          next.source100 = source;
          next.phase = op.phase || phase || "";
        }
        if (op.at) next.at = point(op.at);
        else {
          next.from = point(op.from);
          next.to = point(op.to);
        }
        if (frames.length && op.block) {
          let state = defaultState(op.block);
          if (op.properties)
            state.Properties = { ...state.Properties, ...op.properties };
          for (let t of frames)
            state = transformState09(state, t.turn, t.mirror);
          next.properties = state.Properties;
          if (op.op === "shape") {
            let size = op.size.slice(),
              at = op.at.slice();
            const corner = point(at.map((v, i) => v + size[i] - 1));
            next.at = next.at.map((v, i) => Math.min(v, corner[i]));
            let turn = 0,
              mirror = false;
            for (let t of frames) {
              if (t.mirror) {
                mirror = !mirror;
                turn = (4 - turn + (t.mirror === "z" ? 2 : 0)) % 4;
              }
              turn = (turn + t.turn) % 4;
            }
            next.local100 = { size, turn, mirror: mirror ? "x" : null };
            next.size = turn % 2 ? [size[2], size[1], size[0]] : size.slice();
          }
        }
        out.push(next);
      }
    }
  }
  expand(doc, [], "$", "");
  if (review) {
    review.ops = out.length;
    review.sections = [
      ...new Set(
        out
          .map((o) => o.phase || o.source100?.split(".operations")[0])
          .filter(Boolean),
      ),
    ].slice(0, 60);
  }
  return { ...doc, version: 1, operations: out };
}
function fingerprint100(w) {
  // Revision check for stale local edits. This is not a credential.
  let x = 2166136261,
    y = 0;
  // Undo keeps palette slots for redo. An unused slot is not an edit.
  const g = w.grid,
    used = new Uint8Array(w.palette.length);
  for (let i = 0; i < g.length; i++) {
    used[g[i]] = 1;
    x = Math.imul(x ^ g[i], 16777619);
    y = (Math.imul(31, y) + g[i]) | 0;
  }
  const keys = JSON.stringify([
    w.min,
    w.size,
    w.palette.flatMap((p, id) => (used[id] ? [[id, stateKey(p)]] : [])),
    w.protected || [],
    ...(w.farm ? [w.farm] : []),
  ]);
  for (let i = 0; i < keys.length; i++)
    x = Math.imul(x ^ keys.charCodeAt(i), 16777619);
  return (x >>> 0).toString(36) + "-" + (y >>> 0).toString(36);
}
function validateScope100(a, doc, w, pid, vid) {
  if (a?.readOnly)
    throw Error(
      "El resumen es de solo lectura. Selecciona una zona y exporta el contexto.",
    );
  if (
    !a ||
    a.project !== pid ||
    a.variant !== vid ||
    (a.origin && a.origin.join() !== w.min.join()) ||
    (a.flow12 && !doc.contextId) ||
    a.size.join() != w.size.join()
  )
    throw Error(
      "Este parche corresponde a otro proyecto o variante. Exporta su contexto.",
    );
  if (a.revision && a.revision !== fingerprint100(w))
    throw Error(
      "Contexto desactualizado. Exporta nuevamente la selección de esta variante.",
    );
  if (
    (doc.version === 2 || doc.contextId !== undefined) &&
    (!a.contextId || doc.contextId !== a.contextId)
  )
    throw Error(
      "contextId no coincide. Usa el contexto más reciente de este proyecto.",
    );
}
function compileJob100(doc, base, a) {
  let review = {};
  if (base) auth09 = { ...a, set: authSet09(a) };
  try {
    const w = compileAIDesign(doc, base, review);
    const changes = base ? delta09(base, w) : null;
    if (
      base &&
      !changes.length &&
      JSON.stringify(base.farm || blankFarm11()) ===
        JSON.stringify(w.farm || blankFarm11())
    )
      throw Error("El parche no contiene cambios");
    if (base)
      for (let [x, y, z] of changes) {
        const i = x + w.size[0] * (z + w.size[2] * y);
        if (protectedIndex05(base, i) || !permitPatch09([x, y, z], i))
          throw Error(
            "Cambio derivado no autorizado en [" +
              [x, y, z] +
              "]. Revisa las conexiones en el límite.",
          );
      }
    if(base && a?.addOnly){
      if(changes.some(([, , , prev])=>!isAir(prev.Name))) throw Error("Añadir conserva los bloques existentes. Revisa el parche o autoriza sustituciones en un encargo nuevo.");
      const refs = new Map((w.farm?.entities||[]).map(e=>[e.id,e]));
      for (const e of base.farm?.entities || []) if(JSON.stringify(refs.get(e.id))!==JSON.stringify(e)) throw Error("Añadir conserva las referencias existentes.");
    }
    const totals = Kernel.tally(w.grid, w.palette.length);
    w.total = 0;
    w.counts = new Map();
    for (let [i, n] of totals.entries()) {
      let k = w.palette[i].Name;
      if (n && !isAir(k)) {
        w.total += n;
        w.counts.set(k, (w.counts.get(k) || 0) + n);
      }
    }
    const diagnosis = diagnose096(doc, w, changes);
    if (review.overwritten)
      diagnosis.out.push(
        review.overwritten +
          " detalles sobrescritos. Revisa el orden de las operaciones.",
      );
    return {
      w,
      review,
      changes,
      diagnosis,
      backend: Kernel.wasm ? "Rust / WASM" : "JS compatible",
    };
  } finally {
    auth09 = null;
  }
}
// Worker assembled from the same trusted, static compiler functions. User input only crosses postMessage.
function workerSource100() {
  const pure = {
    types11,
    blankFarm11,
    validateFarm11,
    makeWorld,
    parseAIDesign,
    turnPoint100,
    normalizeDesign100,
    defaultState,
    stateKey,
    linePoints,
    add,
    short,
    isAir,
    connKind,
    normalizeConnections,
    compileAIDesign,
    transformState09,
    protectedIndex05,
    permitPatch09,
    inBounds09,
    authSet09,
    delta09,
    diagnose096,
    compileJob100,
    shapePoints: baseShapePoints094,
  };
  return (
    "const IMAGI_BINARY=" +
    JSON.stringify(IMAGI_BINARY) +
    ";const Kernel=(" +
    createKernel100.toString() +
    ")(" +
    String(!Kernel.wasm) +
    ");" +
    'const MAX_CELLS=32000000,AIR={Name:"minecraft:air"},horizontal=["north","east","south","west"],directions=' +
    JSON.stringify(directions) +
    ";" +
    Object.entries(pure)
      .map(([k, fn]) => "const " + k + "=(" + fn.toString() + ");")
      .join("\n") +
    "let catalog,implicit098,jarVersion,world,selection=null,auth09=null;const index=(x,y,z)=>x+world.size[0]*(z+world.size[2]*y);onmessage=({data})=>{try{catalog=data.catalog;implicit098=data.implicit098;jarVersion=data.jar;world=data.base;let r=compileJob100(data.doc,data.base,data.a);postMessage({result:r},[r.w.grid.buffer])}catch(e){postMessage({error:e.message})}}"
  );
}
function runCompiler100(doc, base, a, signal) {
  if (signal.aborted) return Promise.reject(Error("Validación cancelada"));
  return new Promise((resolve, reject) => {
    let worker,
      url,
      done = false;
    const stop = () => {
      worker?.terminate();
      if (url) URL.revokeObjectURL(url);
      signal.removeEventListener("abort", cancel);
    };
    const cancel = () => {
      done = true;
      stop();
      reject(Error("Validación cancelada"));
    };
    const local = async () => {
      stop();
      try {
        await nextTick05();
        if (signal.aborted) throw Error("Validación cancelada");
        const r = compileJob100(doc, base, a);
        resolve({ ...r, worker: false });
      } catch (e) {
        reject(e);
      }
    };
    try {
      if (!window.Worker) return local();
      url = URL.createObjectURL(
        new Blob([workerSource100()], { type: "text/javascript" }),
      );
      worker = new Worker(url);
      signal.addEventListener("abort", cancel, { once: true });
      worker.onerror = (e) => {
        e.preventDefault();
        if (!done) local();
      };
      worker.onmessage = ({ data }) => {
        done = true;
        stop();
        data.error
          ? reject(Error(data.error))
          : resolve({ ...data.result, worker: true });
      };
      worker.postMessage({
        doc,
        base,
        a,
        catalog,
        implicit098,
        jar: { world_version: jarVersion.world_version },
      });
    } catch (e) {
      local();
    }
  });
}
