# Sistema de informes

Los trabajadores anotan cuánto hicieron de cada tarea y la aplicación calcula lo
que ganaron en el día. Administración ve los informes, marca los pagos y maneja
los productos y sus precios.

- **Frontend:** React, Vite y Tailwind CSS
- **Backend:** Node.js y Express (API REST)
- **Base de datos:** MySQL o MariaDB
- **Pruebas:** Jest, Supertest y Postman

## Ponerlo a funcionar

Necesitas Node.js y tener **MySQL encendido** en XAMPP.

**Ventana 1: el servidor**

```
cd backend
npm install
npm run preparar
npm run dev
```

**Ventana 2: la página**

```
cd frontend
npm install
npm run dev
```

Abre http://localhost:5173 y crea tu perfil. Para volverlo administrador, abre
una tercera ventana:

```
cd backend
npm run admin -- TU_CEDULA
```

Opcional: `npm run ejemplo` agrega tres personas inventadas con dos semanas de informes.

## Pruebas

- **Automáticas:** en `backend`, `npm test`. No usan MySQL ni tocan tus datos.
- **Postman:** importa `pruebas/informes.postman_collection.json`. En la pestaña
  *Variables* de la colección escribe `adminCedula` y `adminClave` de una cuenta
  de administración de prueba, y ejecuta la colección completa en orden.
  No subas a GitHub una colección con tu contraseña escrita.

## Orden para leer el código

| Archivo | Qué hace |
|---|---|
| `backend/sql/crear.sql` | Las tablas |
| `backend/src/rutas/index.js` | Las direcciones de la API y quién puede usarlas |
| `backend/src/servicios/` | Las reglas: informes, productos y usuarios |
| `backend/src/validaciones.js` y `calculos.js` | Revisión de datos y cuentas de dinero |
| `backend/src/repositorio.js` | Todo el SQL |
| `frontend/src/api.js` | Cómo la página le habla a la API |
| `frontend/src/App.jsx` | Qué pantallas ve cada rol |
| `frontend/src/paginas/` | Una pantalla por archivo |

Un informe viaja así: `CrearInforme.jsx` → `api.js` → `rutas` → `servicios/informes.js` → `repositorio.js` → MySQL.

La lista completa de direcciones está en `docs/api.md`.
