"use strict";
// WebGL is optional for a read-only backup of a local database.
const nextTick05 = () => new Promise((r) => setTimeout(r, 0));
function progress05(s) {
  $("recoverState").textContent = s;
}
function notice(s) {
  progress05(s);
}
$("settings09").hidden = $("help").hidden = true;
$("home").hidden = true;
$("assetStatus").textContent = "WebGL 2 no disponible";
const help = document.createElement("main");
help.className = "home-inner";
help.innerHTML =
  '<h2>El navegador no pudo iniciar el visor 3D</h2><p>Comprueba la aceleración por hardware y el diagnóstico gráfico del navegador. Vuelve a abrir este archivo cuando esté disponible WebGL 2.</p><p>Puedes guardar una copia de la biblioteca visible desde este navegador y esta ruta para abrirla en otro equipo o perfil.</p><p id="recoverState" role="status">Leyendo la biblioteca…</p><button id="recover100" disabled>Guardar copia de la biblioteca</button>';
$("home").after(help);
initDB()
  .then(() => {
    progress05(
      projects.length +
        " proyectos · " +
        pieces.length +
        " piezas · " +
        View100.name,
    );
    $("recover100").disabled = false;
    $("recover100").onclick = async () => {
      try {
        await exportBackup06();
      } catch (e) {
        notice(e.message);
      }
    };
  })
  .catch((e) =>
    notice("No se pudo acceder al almacenamiento local. " + e.message),
  );
