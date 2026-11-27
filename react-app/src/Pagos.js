import React from "react";
import Breadcrumb from "./components/Breadcrumb";

function Pagos() {
  return (
    <div className="content" style={{ padding: "7px" }}>
      <Breadcrumb
        parentLabel="Operaciones"
        parentRoute="/dashboard/operaciones"
        currentLabel="Pagos"
      />
      <h1 style={{ marginBottom: 32, textAlign: "center" }}>Pagos</h1>
      <p style={{ textAlign: "center" }}>Página en construcción...</p>
    </div>
  );
}

export default Pagos;
