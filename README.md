# Pulso Gym Web

Interfaz web para consultar y crear clases y entrenadores. Está construida con React, TypeScript y Vite, y consume la API de `gym-api`.

## Desarrollo

1. Inicia `gym-api` y configura allí `DATABASE_URL`. La API escucha en `http://localhost:3000` por defecto.
2. Instala dependencias e inicia esta aplicación:

   ```sh
   npm install
   npm run dev
   ```

La URL de la API se puede cambiar con `VITE_API_URL`; por defecto es `http://localhost:3000`.

## Rutas

- `/` redirige a `/classes`.
- `/classes` muestra clases, su cupo y entrenador, con búsqueda por nombre y contador singular/plural.
- `/classes/new` permite crear una clase y asignarle un entrenador.
- `/trainers` muestra los entrenadores registrados.
- `/trainers/new` permite registrar un entrenador.
- Cualquier otra ruta muestra la página 404.

Para validar el proyecto, ejecuta `npm run build` y `npm run lint`.
