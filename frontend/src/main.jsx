import { createRoot } from 'react-dom/client';
import { ProveedorSesion } from './sesion.jsx';
import App from './App.jsx';
import './estilos.css';

createRoot(document.getElementById('raiz')).render(
  <ProveedorSesion>
    <App />
  </ProveedorSesion>,
);
