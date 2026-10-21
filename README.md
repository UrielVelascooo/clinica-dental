# Dental ITIZ / Velasco

Aplicación React SPA desplegada con Vite, Docker y documentación OpenAPI para la gestión de catálogo y citas clínicas.

## Requisitos

- Docker Engine
- Docker Compose
- Git
- Archivo `.env` con las variables de Firebase

## Instalación

1. Clona el repositorio y entra al proyecto:
   ```bash
   git clone <repo-url>
   cd clinica-dental-copia
   ```

2. Copia el archivo de ejemplo de entorno:
   ```bash
   cp .env.example .env
   ```

3. Ajusta los valores reales de Firebase dentro de `.env`.

4. Levanta la aplicación:
   ```bash
   docker compose up --build
   ```

## Accesos

- Frontend: http://localhost:8080
- Swagger UI: http://localhost:3000

## Variables de entorno

| Variable | Descripción | Ejemplo |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | API key del proyecto Firebase | `your_api_key_here` |
| `VITE_FIREBASE_AUTH_DOMAIN` | Dominio de autenticación Firebase | `your-project.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | ID del proyecto Firebase | `your-project-id` |
| `VITE_FIREBASE_STORAGE_BUCKET` | Bucket de almacenamiento | `your-project.appspot.com` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sender ID para Firebase Cloud Messaging | `123456789012` |
| `VITE_FIREBASE_APP_ID` | ID de la app Firebase | `1:123456789012:web:abcdef1234567890` |
| `VITE_FIREBASE_MEASUREMENT_ID` | Measurement ID de Analytics | `G-XXXXXXXXXX` |
| `PORT` | Puerto del contenedor frontend | `8080` |

## Parada de servicios

Para detener los contenedores:

```bash
docker compose down
```

Si además deseas limpiar volúmenes y redes no usados:

```bash
docker compose down -v
```

## Licencia

Este proyecto se distribuye bajo la licencia MIT. Consulta el archivo `LICENSE` para más detalles.

## Notas de infraestructura

- La aplicación es una SPA de React y se sirve con Nginx en un contenedor.
- El enrutamiento de React Router se gestiona con `try_files $uri $uri/ /index.html`.
- La documentación Swagger queda disponible en `http://localhost:3000`.
- Los archivos de código dentro de `src/` no se modifican y la lógica de autenticación y persistencia sigue realizándose directamente desde Firebase SDK del cliente.
