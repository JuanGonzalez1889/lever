import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft } from "react-bootstrap-icons";

// Migas de pan simples con flecha de "volver" para las subvistas de Operaciones.
function Breadcrumb({ parentLabel, parentRoute, currentLabel }) {
  const navigate = useNavigate();
  const [hover, setHover] = useState(false);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        marginBottom: 20,
      }}
    >
      <button
        type="button"
        onClick={() => navigate(parentRoute)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        title={`Volver a ${parentLabel}`}
        style={{
          width: 32,
          height: 32,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 0,
          margin: 0,
          background: hover ? "#2a3466" : "#1a2140",
          transition: "background 0.15s ease",
        }}
      >
        <ChevronLeft size={14} color="#fff" />
      </button>
      <span style={{ color: "#232342", fontSize: "1rem", fontWeight: 600 }}>
        {parentLabel} <span style={{ opacity: 0.5 }}>›</span> {currentLabel}
      </span>
    </div>
  );
}

export default Breadcrumb;
