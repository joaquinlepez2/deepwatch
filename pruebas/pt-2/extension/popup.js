leerModo().then((r) => {
  document.getElementById("r").textContent = `PT-2 | modo ${r.modo} | valor ${r.valor ?? "-"} | error ${r.error ?? "-"}`;
});
