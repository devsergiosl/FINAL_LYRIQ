<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthApiController;
use App\Http\Controllers\Api\CancionesApiController;
use App\Http\Controllers\Api\ArtistasApiController;
use App\Http\Controllers\Api\GenerosApiController;
use App\Http\Controllers\Api\ListasApiController;
use App\Http\Controllers\Api\PlanesApiController;
use App\Http\Controllers\Api\SpotifyApiController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
| Todas las rutas aquí están bajo /api y devuelven JSON.
*/

// --- Públicas ---
Route::post('/login',    [AuthApiController::class, 'login']);
Route::post('/register', [AuthApiController::class, 'register']);

// Catálogo público (lectura)
Route::get('/canciones',           [CancionesApiController::class, 'index']);
Route::get('/canciones/buscar',    [CancionesApiController::class, 'buscar']);
Route::get('/canciones/{cancion}/preview', [CancionesApiController::class, 'preview']);
Route::get('/canciones/{cancion}', [CancionesApiController::class, 'show']);

Route::get('/artistas',           [ArtistasApiController::class, 'index']);
Route::get('/artistas/{artista}', [ArtistasApiController::class, 'show']);

Route::get('/generos',          [GenerosApiController::class, 'index']);
Route::get('/generos/{genero}', [GenerosApiController::class, 'show']);

Route::get('/planes', [PlanesApiController::class, 'index']);

// Listas públicas (lectura, sin auth)
Route::get('/listas-publicas',  [ListasApiController::class, 'publicas']);
Route::get('/listas/{lista}',   [ListasApiController::class, 'show']);

// Buscador externo Spotify (pasa por nuestro backend para ocultar la clave RAPIDAPI_KEY)
Route::get('/spotify/buscar',    [SpotifyApiController::class, 'buscar']);
Route::get('/spotify/destacadas',[SpotifyApiController::class, 'playlistsDestacadas']);

// Búsqueda externa en Spotify (vía RapidAPI)
Route::get('/spotify/buscar',    [SpotifyApiController::class, 'buscar']);
Route::get('/spotify/playlists', [SpotifyApiController::class, 'playlists']);

// --- Protegidas con token Sanctum ---
Route::middleware('auth:sanctum')->group(function () {
    // Sesión: disponible para cualquier usuario autenticado
    Route::get('/me',     [AuthApiController::class, 'me']);
    Route::post('/logout',[AuthApiController::class, 'logout']);

    // Listas de reproducción: cualquier usuario autenticado gestiona LAS SUYAS
    Route::get   ('/mis-listas',                          [ListasApiController::class, 'misListas']);
    Route::post  ('/listas',                              [ListasApiController::class, 'store']);
    Route::put   ('/listas/{lista}',                      [ListasApiController::class, 'update']);
    Route::delete('/listas/{lista}',                      [ListasApiController::class, 'destroy']);
    Route::post  ('/listas/{lista}/canciones',            [ListasApiController::class, 'agregarCancion']);
    Route::delete('/listas/{lista}/canciones/{cancion}',  [ListasApiController::class, 'quitarCancion']);

    Route::post('/spotify/exportar', [SpotifyApiController::class, 'exportar']);

    // CRUD del catálogo: SOLO ADMINISTRADORES (rol = 'admin')
    Route::middleware('admin.api')->group(function () {
        Route::post  ('/canciones',           [CancionesApiController::class, 'store']);
        Route::post  ('/canciones/importar',  [CancionesApiController::class, 'importar']);
        Route::put   ('/canciones/{cancion}', [CancionesApiController::class, 'update']);
        Route::delete('/canciones/{cancion}', [CancionesApiController::class, 'destroy']);

        Route::post  ('/artistas',           [ArtistasApiController::class, 'store']);
        Route::put   ('/artistas/{artista}', [ArtistasApiController::class, 'update']);
        Route::delete('/artistas/{artista}', [ArtistasApiController::class, 'destroy']);

        Route::post  ('/generos',          [GenerosApiController::class, 'store']);
        Route::put   ('/generos/{genero}', [GenerosApiController::class, 'update']);
        Route::delete('/generos/{genero}', [GenerosApiController::class, 'destroy']);
    });
});
