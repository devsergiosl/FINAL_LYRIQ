# Lyriq · Backend Laravel + Frontend Angular

Este proyecto contiene dos partes:

```
proyecto-final/
├── Lyriq/            ← Backend Laravel 10 (API REST + tu app monolítica original)
└── lyriq-frontend/   ← Frontend Angular 17 standalone
```

El backend mantiene **íntegro** todo lo que ya tenías (rutas web, vistas Blade, controladores, etc.) y le hemos añadido en paralelo una **API REST bajo `/api`** que Angular consume.

---

## 🚀 Arranque rápido

Necesitas **dos terminales** corriendo a la vez: una para Laravel, otra para Angular.

### Terminal 1 — Backend Laravel

```bash
cd Lyriq

# 1. Instalar dependencias PHP
composer install

# 2. Instalar dependencias JS (para Vite, solo si vas a usar las vistas Blade)
npm install

# 3. Copiar .env si no existe
cp .env.example .env
php artisan key:generate

# 4. Configura .env (BD MySQL/SQLite, etc.)
# DB_CONNECTION=mysql
# DB_DATABASE=lyriq
# DB_USERNAME=root
# DB_PASSWORD=

# 5. Migrar y (opcional) poblar la base de datos
php artisan migrate
# php artisan db:seed   # si tienes seeders

# 6. Arrancar el servidor
php artisan serve
```

Backend escuchando en **http://localhost:8000**.

### Terminal 2 — Frontend Angular

```bash
cd lyriq-frontend

# 1. Instalar dependencias
npm install

# 2. Arrancar
npm start
```

Frontend escuchando en **http://localhost:4200**.

---

## ✅ Comprueba que la API funciona

```bash
# Listar canciones (público)
curl http://localhost:8000/api/canciones

# Registrar usuario
curl -X POST http://localhost:8000/api/register \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"name":"Test","email":"test@test.com","password":"123456","password_confirmation":"123456"}'
```

El segundo comando devolverá un `token` que Angular usa automáticamente al hacer login desde su pantalla.

---

## 📡 Endpoints de la API

### Públicos
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/login` | Iniciar sesión |
| POST | `/api/register` | Registrarse |
| GET | `/api/canciones?per_page=15&page=1` | Listar canciones (paginado) |
| GET | `/api/canciones/buscar?q=texto` | Buscar canciones |
| GET | `/api/canciones/{id}` | Ver canción |
| GET | `/api/artistas` | Listar artistas |
| GET | `/api/artistas/{id}` | Ver artista |
| GET | `/api/generos` | Listar géneros |
| GET | `/api/generos/{id}` | Ver género |
| GET | `/api/planes` | Listar planes de suscripción |

### Protegidos (header `Authorization: Bearer <token>`)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/me` | Usuario actual |
| POST | `/api/logout` | Cerrar sesión |
| POST/PUT/DELETE | `/api/canciones[/{id}]` | CRUD canciones |
| POST/PUT/DELETE | `/api/artistas[/{id}]` | CRUD artistas |
| POST/PUT/DELETE | `/api/generos[/{id}]` | CRUD géneros |
| GET | `/api/mis-listas` | Listas del usuario actual |
| GET | `/api/listas/{id}` | Ver lista con canciones |
| POST | `/api/listas` | Crear lista |
| PUT | `/api/listas/{id}` | Editar lista |
| DELETE | `/api/listas/{id}` | Eliminar lista |
| POST | `/api/listas/{id}/canciones` body: `{"cancion_id": N}` | Añadir canción a lista |
| DELETE | `/api/listas/{id}/canciones/{cancion_id}` | Quitar canción de lista |

---

## 🛠️ Funcionalidades del frontend

- Autenticación con token Sanctum (login + registro)
- CRUD completo de canciones, artistas y géneros
- Listas de reproducción privadas/públicas con añadir/quitar canciones
- Búsqueda de canciones con debounce
- Paginación
- Reproductor inferior tipo Spotify con cola, play/pausa, anterior/siguiente, barra de progreso
- Tema oscuro
- Lazy loading en todas las rutas

> ⚠️ **Sobre el reproductor:** Lyriq no almacena archivos de audio. El reproductor simula la reproducción avanzando una barra con un temporizador. Cuando añadas `url_audio` a las canciones, basta con enchufar un `HTMLAudioElement` en `lyriq-frontend/src/app/core/services/player.service.ts`.

---

## 🐛 Problemas frecuentes

**CORS bloquea las peticiones**
Asegúrate de haber arrancado el backend en `http://localhost:8000` y el frontend en `http://localhost:4200`. Tras tocar `config/cors.php`:
```bash
php artisan config:clear
```

**401 al loguearse**
Verifica que la tabla `personal_access_tokens` exista (la crea `php artisan migrate` con Sanctum ya instalado).

**No aparece nada en las listas**
La base de datos está vacía. Crea primero un género, luego un artista (necesita género), luego una canción (necesita artista y género). O lanza tus seeders.

**El frontend no encuentra `@angular/...`**
No ejecutaste `npm install` dentro de `lyriq-frontend/`.

---

## 📂 Qué se modificó del Lyriq original

Solo se **añadieron** archivos nuevos y se **reemplazaron** dos archivos que estaban casi vacíos. Nada de lo que tenías deja de funcionar.

**Nuevos:**
- `Lyriq/app/Http/Controllers/Api/AuthApiController.php`
- `Lyriq/app/Http/Controllers/Api/CancionesApiController.php`
- `Lyriq/app/Http/Controllers/Api/ArtistasApiController.php`
- `Lyriq/app/Http/Controllers/Api/GenerosApiController.php`
- `Lyriq/app/Http/Controllers/Api/ListasApiController.php`
- `Lyriq/app/Http/Controllers/Api/PlanesApiController.php`

**Reemplazados:**
- `Lyriq/routes/api.php` (estaba prácticamente vacío)
- `Lyriq/config/cors.php` (para permitir `localhost:4200`)
