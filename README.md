# RickAndMorty 2025:

Esta es mi api rest para los proyectos del bootcamp "Soy Henry". en ella se incluyen dos funcionalidades 
Refactorizacion de RickAndMorty2024 hecha el 29/03/2025 para subir a Raillway

---

## Refactor arquitectónico y de seguridad — 16/12/2026

Se refactorizó el backend manteniendo 100% de compatibilidad con la base de datos de Railway y el contrato de rutas, incorporando mejoras de arquitectura, rendimiento y seguridad:

### Arquitectura
- **Estructura por features y capa compartida:** reorganización en `src/config/`, `src/models/` (9 modelos Sequelize intactos), `src/shared/` y `src/features/` (`genres`, `platforms`, `favorites`, `cart`, `users`, `videogames`, `payments`).
- **Composición sobre herencia:** `BaseRepository` ORM genérico inyectado por composición en cada repositorio, controladores como clase con métodos arrow y un único *composition root* en `src/shared/dependencies.js`.
- **Mappers y paginación por feature:** cada dominio encapsula su propio mapeo de respuestas y cálculo de paginación.
- **Proveedores actualizados:** Mercado Pago SDK v2 (con validación de firma de webhook) y envío de emails HTTP v3 vía Brevo.
- **Logging por entorno:** `morgan` en modo `dev` (desarrollo), `short` (producción) y deshabilitado en `test`.

### Rendimiento y consultas
- **Vistas públicas de solo lectura sin hidratación ORM:** `GET /videogames`, `GET /games/:id` y `POST /videogamesByIds` utilizan `sequelize.query` parametrizado devolviendo únicamente los campos consumidos por el frontend (reduciendo significativamente el tamaño del payload).
- **Operaciones admin y mutaciones:** mantienen `BaseRepository` (ORM Sequelize) para preservar validaciones, asociaciones y borrado lógico.

### Autenticación, sesiones y permisos
- **Sesión por cookie `HttpOnly`:** `POST /user` y `POST /user/login` emiten la cookie `HttpOnly` (`SameSite=Lax`, `Secure` en producción) con fallback a headers `Authorization` / `x-access-token` en `verifyToken`.
- **Endpoints de sesión:** se agregaron `GET /user/me` (hidratación de sesión) y `POST /user/logout` (limpieza de cookie), junto con CORS configurado con `credentials: true`.
- **Auth0 Session Exchange (JWKS):** nuevo verificador `src/shared/auth/auth0Verifier.js` que valida la firma RS256 del `id_token` de Auth0 contra JWKS (`AUTH0_DOMAIN` y `AUTH0_CLIENT_ID`) antes de emitir la sesión propia.
- **Protección de rutas privadas:** se incorporó `verifyToken` en `GET /getParchuseOrder`, `GET /getOrdersByUserId` y `GET /getRatedPendingItemsByUserId`, y `verifyToken` + `checkRole([0, 2])` en `GET /games`.

### Calidad y pruebas
- **Testing con Vitest:** 53 tests unitarios y de integración pasando (más E2E opcional contra PostgreSQL en `vgametest`), excluidos de producción vía `.railwayignore` y `.dockerignore`.
- **Linter:** `standard` validado con 0 errores.
