import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Route,
  Routes,
  Navigate,
  useLocation,
} from "react-router-dom";
import Login from "./Login";
import Dashboard from "./Dashboard";
import FrancesSimulador from "./FrancesSimulador";
import CuadroCredito from "./CuadroCredito";
import Cotizador from "./Cotizador"; // Agrega el import arriba
import ActivarApi from "./ActivarApi";
import { forceCleanupModalBackdrops } from "./utils/modalCleanup";


const API_URL = process.env.REACT_APP_API_URL; // Leer la URL desde .env
console.log("API_URL (App):", API_URL); // Verificar que se está utilizando el .env

// Si un alert()/confirm() bloqueante corta la transición de cierre de un
// Modal de react-bootstrap, puede quedar un .modal-backdrop huérfano que
// bloquea los clicks en toda la página. Lo limpiamos al cambiar de ruta y
// periódicamente como red de seguridad, por si el cierre puntual no alcanza
// a dispararla (ver utils/modalCleanup.js).
function ModalBackdropCleanup() {
  const location = useLocation();
  useEffect(() => {
    forceCleanupModalBackdrops();
  }, [location]);
  useEffect(() => {
    const interval = setInterval(forceCleanupModalBackdrops, 1500);
    return () => clearInterval(interval);
  }, []);
  return null;
}


function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch(`${API_URL}/api/check-session-admin`, {
          credentials: "include",
        });
        if (response.status === 200) {
          setIsAuthenticated(true);
          setSessionExpired(false);
        } else {
          setIsAuthenticated(false);
          setSessionExpired(true);
        }
      } catch (error) {
        setIsAuthenticated(false);
        setSessionExpired(true);
      }
    };

    checkSession();

    const interval = setInterval(() => {
      checkSession();
    }, 1000000);

    return () => clearInterval(interval);
  }, []);

  return (
    <Router>
      <ModalBackdropCleanup />
      {sessionExpired && window.location.pathname !== "/activar-api" && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            background: "#ffc",
            color: "#a00",
            zIndex: 9999,
            textAlign: "center",
            padding: 10,
          }}
        >
          Tu sesión expiró. Por favor, vuelve a iniciar sesión.
        </div>
      )}
      <Routes>
        <Route path="/activar-api" element={<ActivarApi />} />
        <Route path="/admin/activar-api" element={<ActivarApi />} />
        <Route
          path="/login"
          element={
            <Login
              onLogin={() => {
                setIsAuthenticated(true);
                setSessionExpired(false);
              }}
            />
          }
        />

        {/* El resto del dashboard sí requiere sesión */}
        <Route
          path="/admin"
          element={
            <Login
              onLogin={() => {
                setIsAuthenticated(true);
                setSessionExpired(false);
              }}
            />
          }
        />
      
        <Route
          path="/dashboard/*"
          element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" />}
        />
        <Route path="/frances-simulador" element={<FrancesSimulador />} />
        <Route path="/cuadro-credito" element={<CuadroCredito />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
