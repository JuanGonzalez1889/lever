import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL;
const BASE = `${API_URL}/api/admin/api-externa`;
const http = { withCredentials: true };

const toList = (text) =>
  text
    .split(",")
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);

function ApiExterna() {
  const [config, setConfig] = useState(null);
  const [productos, setProductos] = useState([]);
  const [segmentos, setSegmentos] = useState([]);
  const [clientesApi, setClientesApi] = useState([]);
  const [invitaciones, setInvitaciones] = useState([]);
  const [nuevaInvitacion, setNuevaInvitacion] = useState({ empresa: "", email: "" });
  const [claveCreada, setClaveCreada] = useState(null);
  const [marcasEdit, setMarcasEdit] = useState({});
  const [filtroSegmento, setFiltroSegmento] = useState("");
  const [mensaje, setMensaje] = useState(null);
  const [preview, setPreview] = useState({ anio: "", condicionVehiculo: "", marca: "", resultadoViabilidad: "viable", segmentoId: "", retorno: "SR" });
  const [previewResult, setPreviewResult] = useState(null);
  const [historial, setHistorial] = useState([]);

  const avisar = (texto, tipo = "success") => {
    setMensaje({ texto, tipo });
    setTimeout(() => setMensaje(null), 3500);
  };

  const cargar = useCallback(async () => {
    try {
      const [{ data }, { data: hist }, { data: clients }, { data: invites }] = await Promise.all([
        axios.get(`${BASE}/config`, http),
        axios.get(`${BASE}/historial`, http),
        axios.get(`${BASE}/clientes-api`, http),
        axios.get(`${BASE}/invitaciones`, http),
      ]);
      setConfig(data.config);
      setProductos(data.productos);
      setSegmentos(data.segmentos);
      setHistorial(hist.cambios || []);
      setClientesApi(clients.clientes || []);
      setInvitaciones(invites.invitaciones || []);
      setMarcasEdit(
        Object.fromEntries(
          data.productos.map((p) => [p.key, { incluidas: p.marcasIncluidas.join(", "), excluidas: p.marcasExcluidas.join(", ") }]),
        ),
      );
    } catch (err) {
      avisar(err.response?.status === 403 ? "Solo administradores pueden ver esta sección." : "No se pudo cargar la configuración.", "danger");
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const habilitados = useMemo(() => productos.filter((p) => p.habilitado), [productos]);
  const productosVisibles = useMemo(
    () => productos.filter((p) => !filtroSegmento || String(p.segmentoId) === filtroSegmento),
    [productos, filtroSegmento],
  );

  const guardarConfig = async () => {
    try {
      await axios.put(`${BASE}/config`, config, http);
      avisar("Filtros guardados.");
      cargar();
    } catch (err) {
      avisar(err.response?.data?.message || "No se pudieron guardar los filtros.", "danger");
    }
  };

  const guardarProducto = async (producto, cambios = {}) => {
    const marcas = marcasEdit[producto.key] || { incluidas: "", excluidas: "" };
    try {
      await axios.put(
        `${BASE}/productos`,
        {
          nombre: producto.nombre,
          segmentoId: producto.segmentoId,
          banco: producto.banco,
          habilitado: producto.habilitado,
          marcasIncluidas: toList(marcas.incluidas),
          marcasExcluidas: toList(marcas.excluidas),
          ...cambios,
        },
        http,
      );
      avisar(`"${producto.nombre}" actualizado.`);
      cargar();
    } catch (err) {
      avisar(err.response?.data?.message || "No se pudo guardar el producto.", "danger");
    }
  };

  const verPreview = async () => {
    setPreviewResult(null);
    try {
      const { data } = await axios.post(`${BASE}/preview`, preview, http);
      setPreviewResult(data.productos);
    } catch (err) {
      avisar(err.response?.data?.message || "No se pudo generar la vista previa.", "danger");
    }
  };

  const invitarClienteApi = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${BASE}/invitaciones`, nuevaInvitacion, http);
      setNuevaInvitacion({ empresa: "", email: "" });
      avisar("Invitación enviada. El enlace vence en 48 horas.");
      cargar();
    } catch (err) {
      avisar(err.response?.data?.message || "No se pudo enviar la invitación.", "danger");
    }
  };

  const revocarClienteApi = async (cliente) => {
    if (!window.confirm(`¿Revocar la clave de ${cliente.nombre}? El cliente dejará de acceder a la API.`)) return;
    try {
      await axios.delete(`${BASE}/clientes-api/${cliente.id}`, http);
      avisar(`Clave de "${cliente.nombre}" revocada.`);
      cargar();
    } catch (err) {
      avisar(err.response?.data?.message || "No se pudo revocar la clave.", "danger");
    }
  };

  if (!config) {
    return (
      <div className="container mt-4">
        {mensaje ? <div className={`alert alert-${mensaje.tipo}`}>{mensaje.texto}</div> : <p>Cargando configuración...</p>}
      </div>
    );
  }

  return (
    <div className="container mt-4" style={{ maxWidth: 1100 }}>
      <h2 className="text-center mb-4">Configuración API Externa</h2>
      {mensaje && <div className={`alert alert-${mensaje.tipo} py-2 text-center`}>{mensaje.texto}</div>}

      <div className="card shadow-sm rounded-4 mb-4">
        <div className="card-body">
          <h5 className="mb-2">
            La API está ofreciendo {habilitados.length} de {productos.length} productos
          </h5>
          <p className="text-muted small mb-2">
            Usa las mismas tasas, plazos y LTV de Configuración Productos. La viabilidad es la misma que la web. Solo se
            ofrecen los productos habilitados acá.
          </p>
          {habilitados.length === 0 ? (
            <span className="badge bg-warning text-dark">Ningún producto habilitado: la API no devuelve ofertas</span>
          ) : (
            <div className="d-flex flex-wrap gap-2">
              {habilitados.map((p) => (
                <span key={p.key} className="badge bg-success">
                  {p.nombre} · {p.banco} · {p.segmentoNombre || "Sin segmento"}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card shadow-sm rounded-4 mb-4">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="mb-0">Acceso de clientes</h5>
            <span className="text-muted small">{clientesApi.filter((cliente) => cliente.habilitado).length} claves activas</span>
          </div>
          <form className="row g-2 align-items-end mb-3" onSubmit={invitarClienteApi}>
            <div className="col-md-5">
              <label className="form-label small" htmlFor="nueva-empresa-api">Empresa</label>
              <input
                id="nueva-empresa-api"
                className="form-control"
                value={nuevaInvitacion.empresa}
                maxLength={120}
                onChange={(e) => setNuevaInvitacion({ ...nuevaInvitacion, empresa: e.target.value })}
                placeholder="Nombre de la empresa"
                required
              />
            </div>
            <div className="col-md-5">
              <label className="form-label small" htmlFor="nuevo-email-api">Correo del cliente</label>
              <input
                id="nuevo-email-api"
                className="form-control"
                type="email"
                value={nuevaInvitacion.email}
                maxLength={254}
                onChange={(e) => setNuevaInvitacion({ ...nuevaInvitacion, email: e.target.value })}
                placeholder="nombre@empresa.com"
                required
              />
            </div>
            <div className="col-md-2">
              <button className="btn btn-dark w-100" type="submit">Invitar</button>
            </div>
          </form>
          {invitaciones.length > 0 && (
            <div className="table-responsive mb-3">
              <table className="table table-sm align-middle mb-0">
                <thead><tr><th>Empresa</th><th>Correo</th><th>Invitación</th><th>Venc. Link</th></tr></thead>
                <tbody>
                  {invitaciones.map((invitacion) => (
                    <tr key={invitacion.id}>
                      <td>{invitacion.empresa}</td>
                      <td>{invitacion.email}</td>
                      <td>{invitacion.estado}</td>
                      <td>{new Date(invitacion.expiresAt).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {claveCreada && (
            <div className="alert alert-warning">
              <div className="fw-semibold">Clave de {claveCreada.nombre}: copiala ahora; solo se muestra una vez.</div>
              <div className="d-flex gap-2 mt-2">
                <input className="form-control font-monospace" readOnly value={claveCreada.valor} aria-label="Nueva clave API" />
                <button
                  className="btn btn-outline-dark"
                  type="button"
                  onClick={() => navigator.clipboard.writeText(claveCreada.valor).then(() => avisar("Clave copiada."))}
                >
                  Copiar
                </button>
                <button className="btn btn-outline-secondary" type="button" onClick={() => setClaveCreada(null)}>
                  Cerrar
                </button>
              </div>
            </div>
          )}
          {clientesApi.length === 0 ? (
            <p className="text-muted small mb-0">Todavía no hay clientes activados.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead>
                  <tr><th>Cliente</th><th>Correo</th><th>Identificador</th><th>Estado</th><th>Creada</th><th></th></tr>
                </thead>
                <tbody>
                  {clientesApi.map((cliente) => (
                    <tr key={cliente.id}>
                      <td>{cliente.nombre}</td>
                      <td>{cliente.email || "-"}</td>
                      <td><code>{cliente.keyPrefix}</code></td>
                      <td>{cliente.habilitado ? "Activa" : "Revocada"}</td>
                      <td>{new Date(cliente.createdAt).toLocaleDateString("es-AR")}</td>
                      <td className="text-end">
                        {cliente.habilitado && (
                          <button className="btn btn-sm btn-outline-danger" type="button" onClick={() => revocarClienteApi(cliente)}>
                            Revocar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card shadow-sm rounded-4 mb-4">
        <div className="card-body">
          <h5>Filtros</h5>
          <p className="text-muted small">Apagados, la API ignora estos datos. Encendidos, se aplican igual que en la web.</p>
          <div className="form-check form-switch mb-2">
            <input
              className="form-check-input"
              type="checkbox"
              id="filtrarCategoria"
              checked={config.filtrarCategoria}
              onChange={(e) => setConfig({ ...config, filtrarCategoria: e.target.checked })}
            />
            <label className="form-check-label" htmlFor="filtrarCategoria">
              Filtrar por categoría de producto
            </label>
            {config.filtrarCategoria && (
              <select
                className="form-select form-select-sm d-inline-block ms-3"
                style={{ width: 120 }}
                value={config.categoria || ""}
                onChange={(e) => setConfig({ ...config, categoria: e.target.value || null })}
              >
                <option value="">Elegir...</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
              </select>
            )}
          </div>
          <div className="form-check form-switch mb-2">
            <input
              className="form-check-input"
              type="checkbox"
              id="filtrarSegmento"
              checked={config.filtrarSegmento}
              onChange={(e) => setConfig({ ...config, filtrarSegmento: e.target.checked })}
            />
            <label className="form-check-label" htmlFor="filtrarSegmento">
              Filtrar por segmento del vehículo (el cliente deberá enviar <code>segmentoId</code>)
            </label>
          </div>
          <div className="form-check form-switch mb-3">
            <input
              className="form-check-input"
              type="checkbox"
              id="filtrarRetorno"
              checked={config.filtrarRetorno}
              onChange={(e) => setConfig({ ...config, filtrarRetorno: e.target.checked })}
            />
            <label className="form-check-label" htmlFor="filtrarRetorno">
              Filtrar por retorno CR/SR (el cliente deberá enviar <code>retorno</code>)
            </label>
          </div>
          <button className="btn btn-dark" onClick={guardarConfig}>
            Guardar filtros
          </button>
          {config.updatedBy && (
            <small className="text-muted ms-3">
              Último cambio: {config.updatedBy} · {new Date(config.updatedAt).toLocaleString("es-AR")}
            </small>
          )}
        </div>
      </div>

      <div className="card shadow-sm rounded-4 mb-4">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="mb-0">Productos</h5>
            <select className="form-select form-select-sm" style={{ width: 240 }} value={filtroSegmento} onChange={(e) => setFiltroSegmento(e.target.value)}>
              <option value="">Todos los segmentos</option>
              {segmentos.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="table-responsive">
            <table className="table table-sm align-middle">
              <thead>
                <tr>
                  <th>En API</th>
                  <th>Producto</th>
                  <th>Banco</th>
                  <th>Segmento</th>
                  <th>Plazos</th>
                  <th>Años LTV</th>
                </tr>
              </thead>
              <tbody>
                {productosVisibles.map((p) => {
                  return (
                    <tr key={p.key} className={p.habilitado ? "table-success" : ""}>
                      <td>
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            checked={p.habilitado}
                            onChange={(e) => guardarProducto(p, { habilitado: e.target.checked })}
                          />
                        </div>
                      </td>
                      <td>{p.nombre}</td>
                      <td>{p.banco}</td>
                      <td>{p.segmentoNombre || "-"}</td>
                      <td>{p.plazos.join(", ")}</td>
                      <td>{Array.isArray(p.aniosLtv) && p.aniosLtv.length ? p.aniosLtv.join(", ") : "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card shadow-sm rounded-4 mb-4">
        <div className="card-body">
          <h5>Vista previa</h5>
          <p className="text-muted small">Muestra exactamente qué productos devolvería la API para estos datos.</p>
          <div className="row g-2 align-items-end">
            <div className="col-md-2">
              <label className="form-label small">Año</label>
              <input className="form-control" type="number" value={preview.anio} onChange={(e) => setPreview({ ...preview, anio: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small">Condición</label>
              <select className="form-select" value={preview.condicionVehiculo} onChange={(e) => setPreview({ ...preview, condicionVehiculo: e.target.value })}>
                <option value="">Según año</option>
                <option value="0km">0 km</option>
                <option value="usados">Usados</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small">Marca</label>
              <input className="form-control" value={preview.marca} onChange={(e) => setPreview({ ...preview, marca: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label small">Viabilidad</label>
              <select className="form-select" value={preview.resultadoViabilidad} onChange={(e) => setPreview({ ...preview, resultadoViabilidad: e.target.value })}>
                <option value="viable">Viable</option>
                <option value="viable_observaciones">Viable con observaciones</option>
                <option value="no_viable">No viable</option>
              </select>
            </div>
            {config.filtrarSegmento && (
              <div className="col-md-2">
                <label className="form-label small">Segmento</label>
                <select className="form-select" value={preview.segmentoId} onChange={(e) => setPreview({ ...preview, segmentoId: e.target.value })}>
                  <option value="">Elegir...</option>
                  {segmentos.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {config.filtrarRetorno && (
              <div className="col-md-1">
                <label className="form-label small">Retorno</label>
                <select className="form-select" value={preview.retorno} onChange={(e) => setPreview({ ...preview, retorno: e.target.value })}>
                  <option value="SR">SR</option>
                  <option value="CR">CR</option>
                </select>
              </div>
            )}
            <div className="col-md-2">
              <button className="btn btn-dark w-100" onClick={verPreview}>
                Ver resultado
              </button>
            </div>
          </div>
          {previewResult && (
            <div className="mt-3">
              {previewResult.length === 0 ? (
                <div className="alert alert-warning py-2 mb-0">La API no devolvería productos para estos datos.</div>
              ) : (
                <ul className="list-group">
                  {previewResult.map((p) => (
                    <li key={`${p.nombre}-${p.banco}-${p.segmentoId}`} className="list-group-item">
                      <b>{p.nombre}</b> · {p.banco} · LTV {Math.round(p.ltv * 100)}% · plazos{" "}
                      {p.plazos.map((t) => `${t.plazo} (TNA ${t.interest}%)`).join(", ")}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="card shadow-sm rounded-4 mb-5">
        <div className="card-body">
          <h5>Últimos cambios</h5>
          {historial.length === 0 ? (
            <p className="text-muted small mb-0">Sin cambios registrados.</p>
          ) : (
            <ul className="list-unstyled small mb-0">
              {historial.slice(0, 10).map((h) => (
                <li key={h.id}>
                  {new Date(h.fecha).toLocaleString("es-AR")} · {h.usuario || "-"} · {h.accion} · <code>{h.detalle}</code>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default ApiExterna;
