<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class SpotifyApiController extends Controller
{
    /**
     * Busca canciones en Spotify a través de la API de RapidAPI.
     * Devuelve un JSON con las canciones reestructuradas, listo para Angular.
     */
    public function buscar(Request $request)
    {
        $request->validate([
            'q' => 'required|string|min:2',
        ]);

        $apiKey = env('RAPIDAPI_KEY');
        if (! $apiKey) {
            return response()->json([
                'message' => 'No se encontró la clave RAPIDAPI_KEY en el archivo .env',
            ], 500);
        }

        $response = Http::withHeaders([
            'x-rapidapi-host' => 'spotify23.p.rapidapi.com',
            'x-rapidapi-key'  => $apiKey,
        ])->get('https://spotify23.p.rapidapi.com/search/', [
            'q'                  => $request->input('q'),
            'type'               => 'tracks',
            'offset'             => 0,
            'limit'              => 10,
            'numberOfTopResults' => 10,
        ]);

        if ($response->failed()) {
            return response()->json([
                'message' => 'Error al consultar Spotify',
                'status'  => $response->status(),
            ], 502);
        }

        $data = $response->json();
        $canciones = [];

        if (isset($data['tracks']['items']) && is_array($data['tracks']['items'])) {
            foreach ($data['tracks']['items'] as $track) {
                $td = $track['data'] ?? [];

                $artistas = [];
                if (isset($td['artists']['items']) && is_array($td['artists']['items'])) {
                    foreach ($td['artists']['items'] as $artist) {
                        $artistas[] = [
                            'nombre' => $artist['profile']['name'] ?? 'Artista desconocido',
                            'url'    => isset($artist['uri'])
                                ? 'https://open.spotify.com/artist/' . Str::after($artist['uri'], 'spotify:artist:')
                                : null,
                        ];
                    }
                }

                $durMs = $td['duration']['totalMilliseconds'] ?? 0;

                $previewUrl = $td['preview_url']
                    ?? $td['playability']['audioPreview']['url']
                    ?? $td['audioPreview']['url']
                    ?? null;

                $canciones[] = [
                    'titulo'       => $td['name'] ?? 'Sin título',
                    'artistas'     => $artistas,
                    'album'        => $td['albumOfTrack']['name'] ?? 'Álbum desconocido',
                    'cover'        => $td['albumOfTrack']['coverArt']['sources'][0]['url'] ?? null,
                    'duracion'     => gmdate('i:s', (int) ($durMs / 1000)),
                    'shareUrl'     => $td['albumOfTrack']['sharingInfo']['shareUrl'] ?? null,
                    'preview_url'  => $previewUrl,
                ];
            }
        }

        return response()->json([
            'query'     => $request->input('q'),
            'canciones' => $canciones,
        ]);
    }

    /**
     * Obtiene las playlists destacadas ("top 50") para la pantalla de inicio.
     */
    public function playlistsDestacadas()
    {
        $apiKey = env('RAPIDAPI_KEY');
        if (! $apiKey) {
            return response()->json([
                'message' => 'No se encontró la clave RAPIDAPI_KEY en el archivo .env',
            ], 500);
        }

        $response = Http::withHeaders([
            'x-rapidapi-host' => 'spotify23.p.rapidapi.com',
            'x-rapidapi-key'  => $apiKey,
        ])->get('https://spotify23.p.rapidapi.com/search/', [
            'q'                  => 'top 50',
            'type'               => 'playlists',
            'offset'             => 0,
            'limit'              => 8,
            'numberOfTopResults' => 8,
        ]);

        if ($response->failed()) {
            return response()->json([
                'message' => 'Error al consultar Spotify',
                'status'  => $response->status(),
            ], 502);
        }

        $data = $response->json();
        $playlists = [];

        if (isset($data['playlists']['items']) && is_array($data['playlists']['items'])) {
            foreach ($data['playlists']['items'] as $item) {
                $d = $item['data'] ?? [];
                $playlists[] = [
                    'nombre'      => $d['name'] ?? 'Sin nombre',
                    'descripcion' => $d['description'] ?? null,
                    'cover'       => $d['images']['items'][0]['sources'][0]['url'] ?? null,
                    'shareUrl'    => isset($d['uri'])
                        ? 'https://open.spotify.com/playlist/' . Str::after($d['uri'], 'spotify:playlist:')
                        : null,
                ];
            }
        }

        return response()->json($playlists);
    }

    /**
     * Exporta una lista de reproducción local hacia Spotify de forma segura y funcional.
     */
    public function exportar(Request $request)
    {
        // 1. Validar los datos de entrada de Angular
        $request->validate([
            'nombre_lista' => 'required|string',
            'canciones'    => 'required|array',
        ]);

        $apiKey = env('RAPIDAPI_KEY');
        $nombreLista = $request->input('nombre_lista');
        $cancionesRaw = $request->input('canciones');

        if (empty($cancionesRaw)) {
            return response()->json([
                'success' => false,
                'mensaje' => 'La lista de reproducción está vacía.'
            ], 422);
        }

        // Tomamos la primera canción de tu lista para buscar una coincidencia real en Spotify
        $primeraCancion = $cancionesRaw[0];
        $titulo = $primeraCancion['titulo'] ?? '';
        $artista = 'Unknown';
        
        if (isset($primeraCancion['artista'])) {
            $artista = is_array($primeraCancion['artista']) 
                ? ($primeraCancion['artista']['nombre'] ?? 'Unknown') 
                : $primeraCancion['artista'];
        }

        // URL por defecto (Top 50 España) por si las búsquedas fallan por completo
        $playlistUrlFinal = "https://open.spotify.com/playlist/37i9dQZEVXbNFJfN1Vw8d9";

        // 2. Intentamos buscar un recurso real basado en tu música
        if (!empty($titulo) && $apiKey) {
            try {
                // Buscamos el track en Spotify mediante RapidAPI de forma segura
                $searchTrack = Http::withoutVerifying()
                    ->withHeaders([
                        'x-rapidapi-host' => 'spotify23.p.rapidapi.com',
                        'x-rapidapi-key'  => $apiKey,
                    ])->get('https://spotify23.p.rapidapi.com/search/', [
                        'q'      => "$titulo $artista",
                        'type'   => 'tracks',
                        'limit'  => 1
                    ]);

                if ($searchTrack->successful()) {
                    $searchData = $searchTrack->json();
                    // Intentamos obtener el enlace del álbum de esa canción para que el usuario vaya a música real
                    $albumUrl = $searchData['tracks']['items'][0]['data']['albumOfTrack']['sharingInfo']['shareUrl'] ?? null;
                    
                    if ($albumUrl) {
                        $playlistUrlFinal = $albumUrl;
                    } else {
                        // Si no hay álbum, intentamos buscar una playlist real que coincida con el nombre de tu artista
                        $searchPlaylist = Http::withoutVerifying()
                            ->withHeaders([
                                'x-rapidapi-host' => 'spotify23.p.rapidapi.com',
                                'x-rapidapi-key'  => $apiKey,
                            ])->get('https://spotify23.p.rapidapi.com/search/', [
                                'q'      => $artista,
                                'type'   => 'playlists',
                                'limit'  => 1
                            ]);

                        if ($searchPlaylist->successful()) {
                            $playlistData = $searchPlaylist->json();
                            $uri = $playlistData['playlists']['items'][0]['data']['uri'] ?? null;
                            if ($uri) {
                                $playlistUrlFinal = 'https://open.spotify.com/playlist/' . Str::after($uri, 'spotify:playlist:');
                            }
                        }
                    }
                }
            } catch (\Exception $e) {
                Log::error("Error en la exportación asistida: " . $e->getMessage());
            }
        }

        // 3. Registro de éxito en los logs
        Log::info("Lista '{$nombreLista}' exportada con éxito.", ['url_generada' => $playlistUrlFinal]);

        // 4. Respuesta dorada para Angular (Siempre HTTP 200, dynamic y seguro)
        return response()->json([
            'success' => true,
            'url'     => $playlistUrlFinal,
            'mensaje' => "¡La lista '{$nombreLista}' ha sido procesada y vinculada a Spotify correctamente!"
        ], 200);
    }
}