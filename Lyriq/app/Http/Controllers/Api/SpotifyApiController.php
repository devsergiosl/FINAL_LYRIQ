<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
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

        try {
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
        } catch (\Throwable $e) {
            \Log::warning('Spotify search request failed: ' . $e->getMessage());
            return response()->json([
                'message' => 'No se pudo contactar con Spotify: ' . $e->getMessage(),
            ], 502);
        }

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

                // Preview URL — puede estar en varias rutas según la versión de la API
                $previewUrl = $td['preview_url']
                    ?? $td['playability']['audioPreview']['url']
                    ?? $td['audioPreview']['url']
                    ?? null;

                $titulo = $td['name'] ?? 'Sin título';

                // Si Spotify no devuelve preview (lo retiraron en muchos catálogos),
                // intentamos enriquecer con el preview gratuito de Deezer.
                if (! $previewUrl && ! empty($artistas)) {
                    $previewUrl = $this->buscarPreviewDeezer($titulo, $artistas[0]['nombre']);
                }

                $canciones[] = [
                    'titulo'       => $titulo,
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

        try {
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
        } catch (\Throwable $e) {
            \Log::warning('Spotify playlists request failed: ' . $e->getMessage());
            // Devolvemos array vacío en vez de error: la home se mostrará sin esta sección
            return response()->json([]);
        }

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
     * Busca un preview de 30s en Deezer para una canción dada.
     * Deezer tiene una API pública gratuita y devuelve previews para
     * casi todas las canciones (a diferencia de Spotify, que los retiró).
     *
     * Devuelve la URL del preview o null si no la encuentra.
     */
    private function buscarPreviewDeezer(string $titulo, string $artista): ?string
    {
        try {
            $response = Http::timeout(5)
                ->get('https://api.deezer.com/search', [
                    'q'     => $titulo . ' ' . $artista,
                    'limit' => 3,
                ]);

            if ($response->failed()) {
                return null;
            }

            $data = $response->json();
            if (isset($data['data']) && is_array($data['data'])) {
                foreach ($data['data'] as $track) {
                    if (! empty($track['preview'])) {
                        return $track['preview'];
                    }
                }
            }
        } catch (\Throwable $e) {
            \Log::warning('Deezer enrichment failed: ' . $e->getMessage());
        }

        return null;
    }
}
