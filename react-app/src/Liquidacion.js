import React, { useEffect, useState } from "react";
import axios from "axios";
import Breadcrumb from "./components/Breadcrumb";

const API_URL = process.env.REACT_APP_API_URL;

const ESTADOS = ["Para revisar", "Liquidada", "Pagada"];

function formatFecha(fecha) {
  if (!fecha) return "";
  return fecha.slice(0, 19).replace("T", " ");
}

function Liquidacion() {
  const [operaciones, setOperaciones] = useState([]);

  useEffect(() => {
    axios
      .get(`${API_URL}/api/operaciones`)
      .then((res) => {
        if (res.data.success) setOperaciones(res.data.operaciones);
      })
      .catch((err) => console.error(err));
  }, []);

  const handleEstadoChange = (op, nuevoEstado) => {
    axios
      .put(`${API_URL}/api/operaciones/${op.id}`, { estado: nuevoEstado })
      .then((res) => {
        if (res.data.success) {
          setOperaciones((prev) =>
            prev.map((o) =>
              o.id === op.id ? { ...o, estado: nuevoEstado } : o
            )
          );
        }
      })
      .catch((err) => console.error(err));
  };

  return (
    <div className="content" style={{ padding: "7px" }}>
      <Breadcrumb
        parentLabel="Operaciones"
        parentRoute="/dashboard/operaciones"
        currentLabel="Liquidación"
      />
      <h1 style={{ marginBottom: 32, textAlign: "center" }}>Liquidación</h1>
      <div
        style={{
          background: "#fff",
          borderRadius: "20px",
          padding: "10px",
          margin: "0 auto",
          width: "100%",
          boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
        }}
      >
        <div className="table-scroll" style={{ overflowX: "auto" }}>
          <table className="table align-middle" style={{ marginBottom: 0 }}>
            <thead>
              <tr>
                {[
                  "Cod OP",
                  "Cod Cotización",
                  "Fecha operación",
                  "Fecha prenda",
                  "Nombre",
                  "Apellido",
                  "DNI",
                  "Banco",
                  "Agencia",
                  "Capital",
                  "Monto bruto",
                  "Monto a pagar",
                  "Plazo",
                  "Estado",
                ].map((col) => (
                  <th
                    key={col}
                    className="text-center"
                    style={{
                      borderRight: "1px solid #e0e0e0",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {operaciones.map((op) => (
                <tr key={op.id}>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.id}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.cod_cotizacion}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0", whiteSpace: "nowrap" }}>
                    {formatFecha(op.fecha_operacion)}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0", whiteSpace: "nowrap" }}>
                    {formatFecha(op.fecha_prenda)}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.nombre}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.apellido}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.dni}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.banco || ""}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.agencia || ""}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.capital}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.monto_bruto || ""}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.monto_a_pagar || ""}
                  </td>
                  <td className="text-center" style={{ borderRight: "1px solid #e0e0e0" }}>
                    {op.plazo}
                  </td>
                  <td className="text-center" style={{ minWidth: "150px" }}>
                    <select
                      className="form-select form-select-sm"
                      value={op.estado || "Para revisar"}
                      onChange={(e) => handleEstadoChange(op, e.target.value)}
                    >
                      {ESTADOS.map((estado) => (
                        <option key={estado} value={estado}>
                          {estado}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Liquidacion;
