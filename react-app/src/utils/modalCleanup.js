// react-bootstrap 2.x + React 19/StrictMode a veces deja un .modal-backdrop
// huérfano al cerrar un Modal, bloqueando los clics de toda la página hasta
// refrescar. Se llama tras cada cierre de Modal para forzar la limpieza.
// react-bootstrap 2.x + React 19/StrictMode a veces deja uno o más
// .modal-backdrop huérfanos al cerrar un Modal (sobre todo con modales
// apilados, ej. "ver más" + "generar OP"), bloqueando los clics de toda la
// página hasta refrescar. Se llama tras cada cierre de Modal para
// reconciliar la cantidad de backdrops con la de modales realmente abiertos.
// No usar .remove(): React sigue siendo dueño del nodo y fallaría con removeChild.
function hideBackdrop(el) {
  el.style.display = "none";
  el.style.pointerEvents = "none";
}

// Los componentes informan si hay algún modal abierto según su estado React.
let modalsOpenByState = false;
export function setModalsOpenByState(v) {
  modalsOpenByState = !!v;
  console.log("[modalCleanup] estado modales abiertos:", modalsOpenByState);
}

export function forceCleanupModalBackdrops() {
  setTimeout(() => {
    console.log("[modalCleanup] ejecuta; abiertos por estado:", modalsOpenByState,
      "| .modal.show:", document.querySelectorAll(".modal.show").length,
      "| backdrops:", document.querySelectorAll(".modal-backdrop").length,
      "| .modal:", document.querySelectorAll(".modal").length);
    // Si React tiene un modal abierto, no tocar nada (evita ocultar uno recién abierto).
    if (modalsOpenByState) return;
    const openModals = document.querySelectorAll(".modal.show").length;
    const backdrops = document.querySelectorAll(".modal-backdrop");

    if (openModals === 0) {
      backdrops.forEach(hideBackdrop);
      document.body.classList.remove("modal-open");
      document.body.style.removeProperty("padding-right");
      document.body.style.removeProperty("overflow");
    } else if (backdrops.length > openModals) {
      // Quedan modales abiertos (apilados): dejar como máximo un backdrop
      // por modal y quitar los sobrantes que hayan quedado huérfanos.
      Array.from(backdrops)
        .slice(openModals)
        .forEach(hideBackdrop);
    }

    // A veces el <div class="fade modal"> termina su transición de salida
    // pero el transitionend nunca dispara (React 19/StrictMode), y queda en
    // el DOM con display:block tapando toda la pantalla e interceptando
    // clicks aunque ya no tenga backdrop ni clase "show".
    document.querySelectorAll(".modal.fade:not(.show)").forEach((modalEl) => {
      modalEl.style.display = "none";
      modalEl.style.pointerEvents = "none";
    });
  }, 250);
}

