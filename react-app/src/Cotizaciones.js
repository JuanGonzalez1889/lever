import React, { useEffect, useState } from "react";
import axios from "axios";
import { Table, Button, Modal } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useLocation } from "react-router-dom";
import { CiSearch } from "react-icons/ci";
import "./Cotizaciones.css";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { forceCleanupModalBackdrops, setModalsOpenByState } from "./utils/modalCleanup";

const API_URL = process.env.REACT_APP_API_URL;

function Cotizaciones() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [cotizacionSeleccionada, setCotizacionSeleccionada] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [filtroAgencia, setFiltroAgencia] = useState("");
  const [filtroUsuario, setFiltroUsuario] = useState("");
  const [filtroProducto, setFiltroProducto] = useState("");
  const [filtroFechaDesde, setFiltroFechaDesde] = useState("");
  const [filtroFechaHasta, setFiltroFechaHasta] = useState("");
  const [observacionEditada, setObservacionEditada] = useState("");
  const usuarioActual = sessionStorage.getItem("usuario") || "";
  const rolActual = sessionStorage.getItem("rol") || "";
  const [showGenerarOp, setShowGenerarOp] = useState(false);
  const [montoOp, setMontoOp] = useState("");
  const [plazoOp, setPlazoOp] = useState("");
  const [bancoOp, setBancoOp] = useState("");
  const [montoBrutoOp, setMontoBrutoOp] = useState("");
  const [montoAPagarOp, setMontoAPagarOp] = useState("");
  const [selladoOp, setSelladoOp] = useState("");
  const [habilitarSellado, setHabilitarSellado] = useState(false);
  const [tasaOp, setTasaOp] = useState("");
  const [tasaEditada, setTasaEditada] = useState(false);
  const [productosBancos, setProductosBancos] = useState([]);
  const [configBancosPlazos, setConfigBancosPlazos] = useState([]);

  useEffect(() => {
    axios
      .get(`${API_URL}/api/productos_bancos`)
      .then((res) => res.data.success && setProductosBancos(res.data.productos))
      .catch((err) => console.error("Error productos_bancos:", err));
    axios
      .get(`${API_URL}/api/config-bancos-plazos`, { withCredentials: true })
      .then((res) => res.data.success && setConfigBancosPlazos(res.data.config))
      .catch((err) => console.error("Error config-bancos-plazos:", err));
  }, []);

  const exentoOp = cotizacionSeleccionada?.sellado === "exento";

  // TNA del producto de la cotización: la del plazo ingresado, o la primera cargada.
  useEffect(() => {
    if (!showGenerarOp || !cotizacionSeleccionada || tasaEditada) return;
    let congeladas = null;
    try {
      congeladas = cotizacionSeleccionada.tasas ? JSON.parse(cotizacionSeleccionada.tasas) : null;
    } catch (e) {
      console.error("[Cotizaciones] tasas inválidas", e);
    }
    if (congeladas && Object.keys(congeladas).length) {
      const t = congeladas[plazoOp] ?? congeladas[Object.keys(congeladas)[0]];
      console.log("[Cotizaciones] tasa congelada", { plazo: plazoOp, congeladas, t });
      setTasaOp(t != null ? String(t) : "");
      return;
    }
    // Cotizaciones antiguas sin tasas guardadas: usa la config actual.
    const prod = productosBancos.find((p) => p.nombre === cotizacionSeleccionada.producto);
    const cfgs = prod
      ? configBancosPlazos.filter((c) => String(c.producto_banco_id) === String(prod.id))
      : [];
    const cfg = cfgs.find((c) => Number(c.plazo) === Number(plazoOp)) || cfgs[0];
    console.log("[Cotizaciones] tasa", { producto: cotizacionSeleccionada.producto, plazo: plazoOp, cfg });
    setTasaOp(cfg && cfg.tna != null ? String(cfg.tna) : "");
  }, [showGenerarOp, cotizacionSeleccionada, plazoOp, productosBancos, configBancosPlazos, tasaEditada]);

  // Bruto = neto + comisión c/IVA (21%) + sellado; misma base que calcularCreditoPrendario.
  useEffect(() => {
    if (!showGenerarOp || !cotizacionSeleccionada) return;
    const neto = Number(montoOp);
    if (!neto) {
      setMontoBrutoOp("");
      return;
    }
    const prod = productosBancos.find((p) => p.nombre === cotizacionSeleccionada.producto);
    const cfg = prod
      ? configBancosPlazos.find((c) => String(c.producto_banco_id) === String(prod.id))
      : null;
    const comision = (cfg && cfg.comision ? Number(cfg.comision) : 8) / 100;
    const sellado = habilitarSellado ? Number(selladoOp) || 0 : 0;
    const bruto = neto + neto * comision * 1.21 + sellado;
    console.log("[Cotizaciones] bruto", { neto, comision, sellado, bruto, producto: cotizacionSeleccionada.producto });
    setMontoBrutoOp(bruto.toFixed(2));
  }, [montoOp, selladoOp, habilitarSellado, showGenerarOp, cotizacionSeleccionada, productosBancos, configBancosPlazos]);

  useEffect(() => {
    axios
      .get(`${API_URL}/api/cotizaciones`)
      .then((res) => {
        if (res.data.success) setCotizaciones(res.data.cotizaciones);
      })
      .catch((err) => console.error("Error al cargar cotizaciones:", err));
  }, []);

  useEffect(() => {
    setModalsOpenByState(showModal || showGenerarOp);
  }, [showModal, showGenerarOp]);

  const handleVerMas = (cotizacion) => {
    console.log("[Cotizaciones] abrir detalle", cotizacion?.id);
    setCotizacionSeleccionada(cotizacion);
    setObservacionEditada(cotizacion.observaciones || "");
    setShowModal(true);
  };

  const handleClose = () => {
    setShowModal(false);
    setCotizacionSeleccionada(null);
    forceCleanupModalBackdrops();
  };

  const handleRecotizar = () => {
    if (cotizacionSeleccionada && cotizacionSeleccionada.id) {
      navigate(`/dashboard/cotizador?id=${cotizacionSeleccionada.id}`);
    } else {
      alert("No hay cotización seleccionada");
    }
  };
  // Abrir modal de Generar OP
  const handleGenerarOp = () => {
    console.log("[Cotizaciones] click Generar OP; seleccionada:", cotizacionSeleccionada?.id);
    if (cotizacionSeleccionada) {
      setMontoOp(cotizacionSeleccionada.monto || "");
      setPlazoOp("");
      setBancoOp(cotizacionSeleccionada.banco || cotizacionSeleccionada.producto || "");
      setMontoBrutoOp("");
      setMontoAPagarOp("");
      setSelladoOp("");
      setHabilitarSellado(!exentoOp);
      setTasaEditada(false);
      setShowGenerarOp(true);
    }
  };

  // Cerrar modal de Generar OP
  const handleCloseGenerarOp = () => {
    console.log("[Cotizaciones] cerrar Generar OP");
    setShowGenerarOp(false);
    setMontoOp("");
    setPlazoOp("");
    setBancoOp("");
    setMontoBrutoOp("");
    setMontoAPagarOp("");
    setSelladoOp("");
    forceCleanupModalBackdrops();
  };

  // Confirmar OP (por ahora solo muestra alert)
  const handleConfirmarOp = async () => {
    if (!cotizacionSeleccionada) return;

    try {
      const res = await axios.post(`${API_URL}/api/operaciones`, {
        cod_cotizacion: cotizacionSeleccionada.id,
        nombre: cotizacionSeleccionada.cliente_nombre,
        apellido: cotizacionSeleccionada.cliente_apellido,
        dni: cotizacionSeleccionada.cliente_dni,
        capital: montoOp,
        plazo: plazoOp,
        banco: bancoOp,
        agencia: cotizacionSeleccionada.agencia,
        monto_bruto: montoBrutoOp,
        monto_a_pagar: montoAPagarOp,
      });

      if (res.data.success) {
        // Cerrar el modal antes del alert: un alert bloqueante durante la
        // transición de cierre del Modal deja un .modal-backdrop huérfano
        // que congela toda la pantalla hasta refrescar.
        setShowGenerarOp(false);
        forceCleanupModalBackdrops();
        setTimeout(() => {
          alert("Operación generada correctamente. Cod OP: " + res.data.id);
        }, 300);
      } else {
        alert("Error al generar la operación");
      }
    } catch (err) {
      alert("Error al generar la operación");
      console.error(err);
    }
  };

  const handleGuardarObservacion = () => {
    if (!cotizacionSeleccionada) return;
    axios
      .post(`${API_URL}/api/cotizaciones/observacion`, {
        id: cotizacionSeleccionada.id,
        observaciones: observacionEditada,
      })
      .then((res) => {
        alert("Observación guardada");
        // Actualiza la lista de cotizaciones
        setCotizaciones((prev) =>
          prev.map((c) =>
            c.id === cotizacionSeleccionada.id
              ? { ...c, observaciones: observacionEditada }
              : c,
          ),
        );
        // Actualiza la cotización seleccionada
        setCotizacionSeleccionada((prev) =>
          prev ? { ...prev, observaciones: observacionEditada } : prev,
        );
        // Limpia el campo SOLO después de guardar
        setObservacionEditada("");
      })
      .catch(() => alert("Error al guardar observación"));
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const id = params.get("id");
    if (id && cotizaciones.length > 0) {
      const cot = cotizaciones.find((c) => String(c.id) === String(id));
      if (cot) {
        setCotizacionSeleccionada(cot);
        setShowModal(true);
      }
    }
  }, [location.search, cotizaciones]);

  const [filtro, setFiltro] = useState("");
  const cotizacionesSinDuplicados = cotizaciones.filter(
    (cot, idx, arr) => arr.findIndex((c) => c.id === cot.id) === idx,
  );


  const cotizacionesFiltradas = cotizacionesSinDuplicados.filter((cot) => {
    const texto = filtro.trim().toLowerCase();
    const nombreCompleto =
      `${cot.cliente_nombre || ""} ${cot.cliente_apellido || ""}`.toLowerCase();

    if (texto) {
      const coincide =
        cot.cliente_dni?.toString().toLowerCase().includes(texto) ||
        cot.cliente_nombre?.toLowerCase().includes(texto) ||
        cot.cliente_apellido?.toLowerCase().includes(texto) ||
        nombreCompleto.includes(texto);

      if (!coincide) return false;
    }

    // Filtros avanzados
    if (
      filtroAgencia &&
      !cot.agencia?.toLowerCase().includes(filtroAgencia.trim().toLowerCase())
    ) {
      return false;
    }
    if (
      filtroUsuario &&
      !cot.usuario?.toLowerCase().includes(filtroUsuario.trim().toLowerCase())
    ) {
      return false;
    }
    if (
      filtroProducto &&
      !cot.producto?.toLowerCase().includes(filtroProducto.trim().toLowerCase())
    ) {
      return false;
    }
    const fechaCot = cot.fecha?.slice(0, 10); // "YYYY-MM-DD"
    if (filtroFechaDesde && fechaCot < filtroFechaDesde) {
      return false;
    }
    if (filtroFechaHasta && fechaCot > filtroFechaHasta) {
      return false;
    }

    return true;
  });

  

  const exportarExcel = () => {
    // Solo exporta las cotizaciones filtradas
    const data = cotizacionesFiltradas.map((cot) => {
      // Formatear fecha a "DD/MM/YYYY HH:mm:ss"
      let fechaFormateada = "";
      if (cot.fecha) {
        const fecha = new Date(cot.fecha);
        fechaFormateada = fecha.toLocaleString("es-AR", {
          timeZone: "America/Argentina/Buenos_Aires",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
      }
      return {
        ID: cot.id,
        Fecha: fechaFormateada,
        Nombre: cot.cliente_nombre,
        Apellido: cot.cliente_apellido,
        DNI: cot.cliente_dni,
        Agencia: cot.agencia,
        Agente: cot.agente,
        Producto: cot.producto,
        Monto: cot.monto,
        Usuario: cot.usuario,
        Recotizado: cot.recotizado ? "Sí" : "No",
        Observaciones: cot.observaciones,
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Cotizaciones");

    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], {
      type: "application/octet-stream",
    });
    saveAs(blob, "cotizaciones.xlsx");
  };
  return (
    <div className="content">
      <h1>Cotizaciones</h1>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        {/* Botón de filtros a la izquierda */}
        <Button
          variant="outline-primary"
          size="sm"
          onClick={() => setMostrarFiltros((prev) => !prev)}
          style={{
            borderRadius: 30,
            height: 44,
            minWidth: 150,
            fontSize: "1rem",
            padding: "0 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            whiteSpace: "nowrap",
            lineHeight: "44px",
            marginTop: "3px",
          }}
        >
          {mostrarFiltros ? "Ocultar filtros" : "Filtros avanzados"}
        </Button>

        {/* Buscador a la derecha */}
        <div
          style={{
            position: "relative",
            width: 270,
            height: 44,
            display: "flex",
            alignItems: "center",
          }}
        >
          <input
            type="text"
            className="form-control"
            style={{
              paddingRight: 44,
              borderRadius: 30,
              height: 44,
              fontSize: "1rem",
              margin: 0,
            }}
            placeholder="Buscar por DNI, nombre o apellido"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
          />
          <span
            style={{
              position: "absolute",
              right: 8,
              top: "50%",
              transform: "translateY(-50%)",
              background: "linear-gradient(135deg, #7de2fc 0%, #b9b6e5 100%)",
              borderRadius: "50%",
              width: 32,
              height: 32,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
            }}
          >
            <CiSearch size={20} color="#fff" />
          </span>
        </div>
      </div>

      {/* Filtros avanzados debajo del botón, alineados a la izquierda */}
      {mostrarFiltros && (
        <div
          style={{
            display: "flex",
            gap: 12,
            justifyContent: "flex-start", // <-- cambia a flex-start
            marginBottom: 12,
            flexWrap: "wrap",
          }}
        >
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: "168px", height: "40px", fontSize: "21px" }}
            placeholder="Agencia"
            value={filtroAgencia}
            onChange={(e) => setFiltroAgencia(e.target.value)}
          />
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: "168px", height: "40px", fontSize: "21px" }}
            placeholder="Usuario"
            value={filtroUsuario}
            onChange={(e) => setFiltroUsuario(e.target.value)}
          />
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: "168px", height: "40px", fontSize: "21px" }}
            placeholder="Producto"
            value={filtroProducto}
            onChange={(e) => setFiltroProducto(e.target.value)}
          />
          <input
            type="date"
            className="form-control"
            style={{ maxWidth: "168px", height: "40px", marginTop: "3px" }}
            value={filtroFechaDesde}
            onChange={(e) => setFiltroFechaDesde(e.target.value)}
            placeholder="Desde"
          />
          <input
            type="date"
            className="form-control"
            style={{ maxWidth: "168px", height: "40px", marginTop: "3px" }}
            value={filtroFechaHasta}
            onChange={(e) => setFiltroFechaHasta(e.target.value)}
            placeholder="Hasta"
          />
          {/* SOLO ADMIN: Botón de exportar a Excel */}
          {rolActual === "admin" && (
            <span
              className="icono-descargar-excel"
              onClick={exportarExcel}
              title="Descargar Excel"
              style={{
                cursor: "pointer",
                marginLeft: 10,
                display: "flex",
                alignItems: "center",
              }}
            >
              {/* SVG del ícono */}
              <svg
                viewBox="0 0 32 32"
                width="36"
                height="36"
                fill="#7de2fc"
                style={{ transition: "transform 0.2s" }}
              >
                <g>
                  <path
                    d="M598,1011 C598,1012.1 597.104,1013 596,1013 L572,1013 C570.896,1013 570,1012.1 570,1011 L570,987 C570,985.896 570.896,985 572,985 L596,985 C597.104,985 598,985.896 598,987 L598,1011 L598,1011 Z M596,983 L572,983 C569.791,983 568,984.791 568,987 L568,1011 C568,1013.21 569.791,1015 572,1015 L596,1015 C598.209,1015 600,1013.21 600,1011 L600,987 C600,984.791 598.209,983 596,983 L596,983 Z M589.121,999.465 L585,1003.59 L585,993 C585,992.447 584.553,992 584,992 C583.448,992 583,992.447 583,993 L583,1003.59 L578.879,999.465 C578.488,999.074 577.855,999.074 577.465,999.465 C577.074,999.855 577.074,1000.49 577.465,1000.88 L583.121,1006.54 C583.361,1006.78 583.689,1006.85 584,1006.79 C584.311,1006.85 584.639,1006.78 584.879,1006.54 L590.535,1000.88 C590.926,1000.49 590.926,999.855 590.535,999.465 C590.146,999.074 589.512,999.074 589.121,999.465 L589.121,999.465 Z"
                    transform="translate(-568 -983)"
                  />
                </g>
              </svg>
            </span>
          )}
        </div>
      )}
      <div className="table-scroll">
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>ID</th>
              <th>Fecha</th>
              <th>Nombre</th>
              <th>Apellido</th>
              <th>DNI</th>
              <th>Agencia</th>
              <th>Agente</th>
              <th>Producto</th>
              <th>Monto</th>
              <th>Usuario</th>
              <th>Recotizado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {cotizacionesFiltradas.map((cot) => (
              <tr key={cot.id}>
                <td>{cot.id}</td>
                <td>
                  {cot.fecha
                    ? new Date(cot.fecha.replace(" ", "T")).toLocaleString(
                        "es-AR",
                        {
                          timeZone: "America/Argentina/Buenos_Aires",
                          hour12: false,
                        },
                      )
                    : ""}
                </td>
                <td>{cot.cliente_nombre}</td>
                <td>{cot.cliente_apellido}</td>
                <td>{cot.cliente_dni}</td>
                <td>{cot.agencia}</td>
                <td>{cot.agente}</td>
                <td>{cot.producto}</td>
                <td>${cot.monto?.toLocaleString("es-AR")}</td>
                <td>{cot.usuario}</td>
                <td>{cot.recotizado ? "Sí" : "No"}</td>
                <td style={{ textAlign: "center" }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleVerMas(cot)}
                    title="Ver más datos de cotización"
                    style={{
                      borderRadius: "50%",
                      width: 44,
                      height: 44,
                      padding: 0,
                      background:
                        "linear-gradient(135deg, #7de2fc 0%, #b9b6e5 100%)",
                      border: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
                      color: "#fff",
                      fontSize: "1.6rem",
                      marginTop: "0px",
                    }}
                  >
                    ⋮
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      
      <Modal show={showModal} onHide={handleClose} centered animation={false}>
        <Modal.Header closeButton>
          <Modal.Title>Detalle de cotización</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {cotizacionSeleccionada && (
            <div>
              <p>
                <strong>ID:</strong> {cotizacionSeleccionada.id}
              </p>
              {cotizacionSeleccionada.cotizacion_original_id && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 12,
                  }}
                >
                  <span style={{ fontWeight: "bold", marginRight: 10 }}>
                    Cotización original:
                  </span>
                  <Button
                    variant="primary"
                    style={{
                      borderRadius: 30,
                      height: 40,
                      minWidth: 100,
                      fontSize: "1.2rem",
                      fontWeight: "bold",
                      background:
                        "linear-gradient(3deg, #484892f5 0%, rgb(35, 35, 66) 100%)",
                      color: "#fff",
                      border: "none",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
                      padding: "0 24px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      marginTop: "0px",
                    }}
                    onClick={() =>
                      navigate(
                        `/dashboard/cotizaciones?id=${cotizacionSeleccionada.cotizacion_original_id}`,
                      )
                    }
                  >
                    COD {cotizacionSeleccionada.cotizacion_original_id}
                  </Button>
                </div>
              )}
              <p>
                <strong>Fecha:</strong>{" "}
                {cotizacionSeleccionada.fecha?.slice(0, 19).replace("T", " ")}
              </p>
              <p>
                <strong>Cliente:</strong>{" "}
                {cotizacionSeleccionada.cliente_nombre}{" "}
                {cotizacionSeleccionada.cliente_apellido} (
                {cotizacionSeleccionada.cliente_dni})
              </p>
              <p>
                <strong>Agencia:</strong> {cotizacionSeleccionada.agencia}
              </p>
              <p>
                <strong>Banco:</strong> {cotizacionSeleccionada.banco}
              </p>
              <p>
                <strong>Producto:</strong> {cotizacionSeleccionada.producto}
              </p>
              <p>
                <strong>Monto:</strong> $
                {cotizacionSeleccionada.monto?.toLocaleString("es-AR")}
              </p>
              <p>
                <strong>Vehículo:</strong>{" "}
                {cotizacionSeleccionada.vehiculo_marca}{" "}
                {cotizacionSeleccionada.vehiculo_modelo}{" "}
                {cotizacionSeleccionada.vehiculo_anio} ($
                {cotizacionSeleccionada.vehiculo_precio?.toLocaleString(
                  "es-AR",
                )}
                )
              </p>
              <p>
                <strong>Persona:</strong> {cotizacionSeleccionada.persona}
              </p>
              <p>
                <strong>Sellado:</strong> {cotizacionSeleccionada.sellado}
              </p>
              <p>
                <strong>Usuario:</strong> {cotizacionSeleccionada.usuario}
              </p>
              {cotizacionSeleccionada.fiador_nombre &&
                cotizacionSeleccionada.fiador_dni && (
                  <p>
                    <b>Fiador:</b> {cotizacionSeleccionada.fiador_nombre}{" "}
                    {cotizacionSeleccionada.fiador_apellido} (
                    {cotizacionSeleccionada.fiador_dni})
                  </p>
                )}
              <p>
                <strong>Observaciones:</strong>
                {cotizacionSeleccionada.observaciones && (
                  <span style={{ marginLeft: 8 }}>
                    {cotizacionSeleccionada.observaciones}
                  </span>
                )}
              </p>
              <textarea
                className="form-control"
                style={{ minHeight: 60, resize: "vertical", marginBottom: 12 }}
                value={observacionEditada}
                onChange={(e) => setObservacionEditada(e.target.value)}
                placeholder="Escriba una observación..."
              />
              <Button
                variant="success"
                size="sb"
                style={{
                  borderRadius: 20,
                  marginBottom: 12,
                  fontWeight: "bold",
                  background:
                    "linear-gradient(135deg, #232342 0%, #232342 100%)",
                  color: "#232342",
                  border: "none",
                  width: 227,
                }}
                onClick={() => {
                  handleGuardarObservacion();
                  setObservacionEditada(""); // limpia el campo
                }}
              >
                Guardar observación
              </Button>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <div
            className="w-100 d-flex justify-content-start mb-4 ms-5"
            style={{ gap: "16px" }}
          >
            <Button
              variant="primary"
              onClick={handleRecotizar}
              style={{
                borderRadius: 30,
                height: 44,
                minWidth: 120,
                fontSize: "14px",
                fontWeight: "bold",
                background: "linear-gradient(135deg, #232342 0%, #232342 100%)",
                color: "#fff",
                border: "none",
                boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
                letterSpacing: "1px",
              }}
            >
              RE COTIZAR
            </Button>
            <Button
              variant="success"
              onClick={handleGenerarOp}
              style={{
                borderRadius: 30,
                height: 44,
                minWidth: 120,
                fontSize: "14px",
                fontWeight: "bold",
                background: "linear-gradient(135deg, #7de2fc 0%, #b9b6e5 100%)",
                color: "#232342",
                border: "none",
                boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
                letterSpacing: "1px",
              }}
            >
              GENERAR OP
            </Button>
          </div>
          {/* <div className="w-100 d-flex justify-content-center pb-4">
            <Button
              variant="primary"
              onClick={handleClose}
              style={{
                borderRadius: 30,
                height: 44,
                minWidth: 160,
                fontSize: "16px",
                fontWeight: "bold",
                background: "linear-gradient(135deg, #232342 0%, #232342 100%)",
                color: "#fff",
                border: "none",
                boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
                letterSpacing: "1px",
              }}
            >
              Cerrar
            </Button>
          </div> */}
        </Modal.Footer>
      </Modal>

      {/* Modal de Generar OP */}
      <Modal show={showGenerarOp} onHide={handleCloseGenerarOp} centered animation={false}>
        <Modal.Header closeButton>
          <Modal.Title>Confirmar operación</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ fontWeight: "bold" }}>Monto neto:</label>
              <input
                type="number"
                className="form-control"
                value={montoOp}
                onChange={(e) => setMontoOp(e.target.value)}
                style={{ marginTop: 6 }}
              />
            </div>
            <div>
              <label style={{ fontWeight: "bold" }}>Plazo:</label>
              <input
                type="number"
                className="form-control"
                value={plazoOp}
                onChange={(e) => setPlazoOp(e.target.value)}
                style={{ marginTop: 6 }}
                placeholder="Ingrese plazo en meses"
              />
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontWeight: "bold" }}>Banco:</label>
                <input
                  type="text"
                  className="form-control"
                  value={bancoOp}
                  onChange={(e) => setBancoOp(e.target.value)}
                  style={{ marginTop: 6, fontSize: 16, height: 38 }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontWeight: "bold" }}>Tasa (TNA %):</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  value={tasaOp}
                  onChange={(e) => {
                    setTasaEditada(true);
                    setTasaOp(e.target.value);
                  }}
                  style={{ marginTop: 6, fontSize: 16, height: 38 }}
                />
              </div>
            </div>
            <div>
              <label style={{ fontWeight: "bold" }}>Sellado:</label>
              <input
                type="number"
                className="form-control"
                value={habilitarSellado ? selladoOp : 0}
                onChange={(e) => setSelladoOp(e.target.value)}
                disabled={!habilitarSellado}
                style={{ marginTop: 6 }}
                placeholder="Ingrese monto del sellado"
              />
              <div style={{ marginTop: 6, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 6 }}>
                <input
                  type="checkbox"
                  id="habilitarSellado"
                  checked={habilitarSellado}
                  onChange={(e) => setHabilitarSellado(e.target.checked)}
                  style={{ margin: 0, cursor: "pointer" }}
                />
                <label htmlFor="habilitarSellado" style={{ fontWeight: "normal", margin: 0, cursor: "pointer" }}>
                  Habilitar sellado
                </label>
              </div>
            </div>
            <div>
              <label style={{ fontWeight: "bold" }}>Monto bruto:</label>
              <input
                type="number"
                className="form-control"
                value={montoBrutoOp}
                disabled
                readOnly
                style={{ marginTop: 6 }}
              />
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="success"
            onClick={handleConfirmarOp}
            style={{
              borderRadius: 30,
              minWidth: 140,
              fontWeight: "bold",
              background: "linear-gradient(135deg, #7de2fc 0%, #b9b6e5 100%)",
              color: "#232342",
              border: "none",
            }}
          >
            Confirmar
          </Button>
          <Button
            variant="secondary"
            onClick={handleCloseGenerarOp}
            style={{
              borderRadius: 30,
              minWidth: 140,
              fontWeight: "bold",
              background: "linear-gradient(135deg, #232342 0%, #232342 100%)",
              color: "#fff",
              border: "none",
            }}
          >
            Cancelar
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default Cotizaciones;
