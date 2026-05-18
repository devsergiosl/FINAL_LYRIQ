# Importar canciones de Spotify a Lyriq

Parche que añade un botón **➕ Importar** en cada resultado del buscador de Spotify, visible solo para administradores. Al pulsarlo, la canción se guarda en la BD de Lyriq creando el artista si no existe.

## Cómo funciona

Cuando un admin pulsa **➕ Importar**:

1. El frontend envía a `POST /api/canciones/importar` los datos del track de Spotify.
2. El backend:
   - Crea (o reusa) el género **"Importado de Spotify"** la primera vez.
   - Busca el artista por nombre (case-insensitive). Si no existe, lo crea y le asigna ese género por defecto.
   - Comprueba si ya existe una canción con el mismo título y artista. Si existe, no la duplica (pero actualiza el `preview_url` si la nueva tiene y la antigua no).
   - Si no existe, crea la canción con título, álbum, duración, `preview_url` y `numero_reproducciones = 0`.

El botón muestra cuatro estados visuales según lo que pase:

| Estado | Texto | Acción |
|---|---|---|
| **idle** | ➕ Importar | Botón clicable |
| **importing** | ⏳ Importando… | Spinner mientras espera |
| **imported** | ✓ Importada | Canción creada con éxito (verde) |
| **existed** | ⓘ Ya existe | Ya estaba en la BD (gris) |
| **error** | ✗ Error · Reintentar | Algo falló, clic para reintentar (rojo) |

## Cambios

### Backend
| Archivo | Cambio |
|---|---|
| `app/Http/Controllers/Api/CancionesApiController.php` | Modificado — método `importar()` nuevo |
| `routes/api.php` | Modificado — ruta `POST /api/canciones/importar` dentro del bloque `admin.api` |

### Frontend
| Archivo | Cambio |
|---|---|
| `src/app/core/services/canciones.service.ts` | Modificado — interfaz `ImportarSpotifyPayload`, `ImportarResponse`, método `importarDesdeSpotify()` |
| `src/app/features/spotify/spotify-buscador.component.ts` | Modificado — botón de importar con sus 5 estados |

## Cómo aplicar

1. **Ctrl+C** en las dos terminales (backend y frontend).
2. Descomprime el ZIP sobre `proyecto-final/`, sobreescribiendo.
3. Reinicia el backend:
   ```cmd
   cd Lyriq
   php artisan route:clear
   php artisan serve
   ```
4. Reinicia el frontend:
   ```cmd
   cd lyriq-frontend
   npm start
   ```

## Cómo probar

1. Inicia sesión como **admin**.
2. Ve a **🔍 Spotify** y busca cualquier artista (ej. "bad bunny").
3. En cada resultado verás un botón **➕ Importar** junto al de Preview.
4. Pulsa Importar:
   - La primera vez: aparece ⏳ Importando… → luego ✓ Importada.
   - Si vuelves a buscar lo mismo o la canción ya estaba: aparece directamente ⓘ Ya existe.
5. Ve a **Canciones** → al final de la lista (paginación) verás la nueva canción importada.
6. Ve a **Artistas** → si el artista no existía, ahora aparece.
7. Ve a **Géneros** → verás el género "Importado de Spotify" creado automáticamente.

## Verificación desde la terminal

Logueate como admin y guarda el token:

```cmd
curl -X POST http://localhost:8000/api/login ^
  -H "Content-Type: application/json" ^
  -H "Accept: application/json" ^
  -d "{\"email\":\"admin@lyriq.com\",\"password\":\"...\"}"
```

Importa una canción de prueba con el token:

```cmd
curl -X POST http://localhost:8000/api/canciones/importar ^
  -H "Authorization: Bearer TU_TOKEN_AQUI" ^
  -H "Content-Type: application/json" ^
  -H "Accept: application/json" ^
  -d "{\"titulo\":\"Test Song\",\"artista\":\"Test Artist\",\"album\":\"Test Album\",\"duracion\":\"03:30\"}"
```

Debe devolver `201 Created` con `created: true`. Si lo vuelves a ejecutar, devolverá `200 OK` con `created: false`.

## Notas

- Si una canción ya estaba en la BD pero **sin** `preview_url`, importarla de Spotify actualizará el preview. Útil para enriquecer canciones antiguas.
- Si un usuario no admin intenta llamar al endpoint directamente, recibirá `403 Solo los administradores pueden realizar esta acción`.
- El género "Importado de Spotify" se crea con `popularidad: 50`, `origen: Spotify`. Puedes editarlo desde la vista de géneros si quieres personalizarlo.
- Si quieres reasignar canciones importadas a un género específico (rock, reggaeton, etc.), edita la canción desde el admin después de importarla.
