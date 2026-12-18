# API REST

Dirección base: `http://localhost:3000/api`. Todo entra y sale en JSON.
Las rutas protegidas piden la cabecera `Authorization: Bearer <token>`.

| Método | Ruta | Quién | Qué hace | Éxito | Errores |
|---|---|---|---|---|---|
| GET | `/salud` | Todos | Revisa la API y la base de datos | 200 | 503 |
| POST | `/auth/registro` | Todos | Crea un trabajador y entrega su token | 201 | 400, 409 |
| POST | `/auth/ingreso` | Todos | Entrega un token válido por 10 horas | 200 | 401, 429 |
| GET | `/perfil` | Con sesión | Datos propios | 200 | 401 |
| PUT | `/perfil` | Con sesión | Cambia datos o contraseña | 200 | 400, 401 |
| GET | `/productos` | Todos | Productos disponibles | 200 | |
| GET | `/productos/todos` | Administración | Incluye los que se quitaron | 200 | 401, 403 |
| GET | `/productos/:id` | Todos | Un producto | 200 | 404 |
| POST | `/productos` | Administración | Crea un producto | 201 | 400, 401, 403, 409 |
| PUT | `/productos/:id` | Administración | Cambia nombre, precio, unidad o foto | 200 | 400, 403, 404, 409 |
| PATCH | `/productos/:id` | Administración | Lo quita o lo vuelve a mostrar | 200 | 400, 403, 404 |
| DELETE | `/productos/:id` | Administración | Lo elimina si nadie lo ha usado | 204 | 403, 404, 409 |
| GET | `/informes` | Trabajador | Sus informes | 200 | 401 |
| GET | `/informes?desde=&hasta=` | Administración | Los de todos entre dos fechas | 200 | 400, 401 |
| GET | `/informes/:id` | Dueño o administración | Un informe con sus tareas | 200 | 401, 404 |
| POST | `/informes` | Trabajador | Crea el informe de un día | 201 | 400, 401, 403, 409 |
| PUT | `/informes/:id` | Dueño | Reemplaza sus tareas | 200 | 400, 404, 409 |
| DELETE | `/informes/:id` | Dueño | Lo elimina si no está pagado | 204 | 404, 409 |
| PATCH | `/informes/estado` | Administración | Marca varios como pagados o pendientes | 204 | 400, 403, 409 |

Todos los errores tienen la misma forma: `{ "error": "Explicación" }`.

## Ejemplo: crear un informe

```json
POST /api/informes
{
  "fecha": "2026-01-05",
  "lineas": [{ "tareaId": "coser", "cantidad": 100, "personas": 1 }]
}
```

El servidor busca el precio en la base de datos y calcula el total. Si alguien
envía otro precio, se ignora.

## Relación entre las tablas

```mermaid
erDiagram
  usuarios ||--o{ informes : "envía"
  usuarios |o--o{ informes : "paga"
  informes ||--|{ informe_tareas : "contiene"
  tareas ||--o{ informe_tareas : "se usa en"
  usuarios { int id PK
    varchar cedula UK
    enum rol }
  tareas { varchar id PK
    decimal precio
    tinyint activa }
  informes { int id PK
    int usuario_id FK
    date fecha
    decimal total
    enum estado }
  informe_tareas { int id PK
    int informe_id FK
    varchar tarea_id FK
    decimal cantidad
    int personas
    decimal subtotal }
```
