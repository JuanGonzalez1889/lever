import React, { useState } from "react";
import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL ||
  (process.env.NODE_ENV === "development" ? "http://127.0.0.1:5000" : "https://api.lever.com.ar");
const API_BASE_URL = `${API_URL.replace(/\/$/, "")}/api-external/v1`;

function ActivarApi() {
  const [estado, setEstado] = useState("listo");
  const [empresa, setEmpresa] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState("");

  const activar = async () => {
    const token = window.location.hash.slice(1);
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      setEstado("error");
      setError("El enlace no contiene un token de activación. Solicitá una nueva invitación a Lever.");
      return;
    }

    setEstado("activando");
    try {
      const { data } = await axios.post(`${API_URL}/api-external/activate`, { token });
      setEmpresa(data.empresa);
      setApiKey(data.apiKey);
      setEstado("activada");
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo completar la activación.");
      setEstado("error");
    }
  };

  return (
    <main className="api-activation-page">
      <div className="api-activation-panel">
        <p className="api-activation-eyebrow">Lever · API</p>
        <h1>Activar acceso</h1>
        {estado === "listo" && (
          <>
            <p className="api-activation-copy">Este enlace te permite activar el acceso de tu empresa y generar una clave privada.</p>
            <button type="button" className="api-activation-button" onClick={activar}>Activar acceso</button>
          </>
        )}
        {estado === "activando" && <p className="api-activation-copy" role="status">Activando el acceso...</p>}
        {estado === "error" && <div className="api-activation-error" role="alert">{error}</div>}
        {estado === "activada" && (
          <>
            <div className="api-activation-success">
              <h2>Acceso activado para {empresa}</h2>
              <p>Guardá esta clave ahora. No volverá a mostrarse.</p>
              <div className="api-activation-key-row">
                <input className="api-activation-key" readOnly value={apiKey} aria-label="Clave API" />
                <button
                  className="api-activation-button api-activation-copy-button"
                  type="button"
                  onClick={() => navigator.clipboard.writeText(apiKey)}
                >Copiar</button>
              </div>
            </div>
            <section className="api-activation-guide" aria-labelledby="api-guide-title">
              <h2 id="api-guide-title">Probá tu conexión</h2>
              <ol>
                <li>Guardá tu clave en un lugar seguro; no la compartas ni la publiques en el código.</li>
                <li>Incluí el encabezado <code>x-api-key</code> en cada solicitud.</li>
                <li>Consultá los segmentos disponibles con este comando:</li>
              </ol>
              <pre><code>{`curl.exe -H "x-api-key: TU_API_KEY" "${API_BASE_URL}/vehiculos/segmentos"`}</code></pre>
              <p>Reemplazá <code>TU_API_KEY</code> por la clave que acabás de copiar. La respuesta incluye los segmentos de vehículos disponibles.</p>
              <p className="api-activation-flow">Flujo habitual: segmentos → marcas y modelos → viabilidad → productos → simulación.</p>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default ActivarApi;
