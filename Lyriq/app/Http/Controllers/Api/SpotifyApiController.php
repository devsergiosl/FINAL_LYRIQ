<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class SpotifyApiController extends Controller
{
    /**
     * Busca canciones en Spotify a través de RapidAPI (spotify23.p.rapidapi.com).
     *
     * La clave RAPIDAPI_KEY vive en el servidor (.env) para no exponerla al navegador.
     * Si Spotify no devuelve preview para una canción, intentamos enriquecerla con
     * la API gratuita de Deezer (ver buscarPreviewDeezer).
     *
     * Respuesta: { query: string, canciones: SpotifyCancion[] }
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

                // Extraemos todos los artistas de la canción (puede haber varios)
                $artistas = [];
                if (isset($td['artists']['items']) && is_array($td['artists']['items'])) {
                    foreach ($td['artists']['items'] as $artist) {
                        $artistas[] = [
                            'nombre' => $artist['profile']['name'] ?? 'Artista desconocido',
                            // Construimos la URL del artista en Spotify a partir de su URI
                            'url'    => isset($artist['uri'])
                                ? 'https://open.spotify.com/artist/' . Str::after($artist['uri'], 'spotify:artist:')
                                : null,
                        ];
                    }
                }

                // Duración en milisegundos → convertimos a MM:SS más abajo con gmdate
                $durMs = $td['duration']['totalMilliseconds'] ?? 0;

                // El preview_url puede estar en diferentes rutas según la versión de la API de RapidAPI
                $previewUrl = $td['preview_url']
                    ?? $td['playability']['audioPreview']['url']
                    ?? $td['audioPreview']['url']
                    ?? null;

                $titulo = $td['name'] ?? 'Sin título';

                // Spotify retiró muchos previews en 2023; Deezer los sigue teniendo gratis
                if (! $previewUrl && ! empty($artistas)) {
                    $previewUrl = $this->buscarPreviewDeezer($titulo, $artistas[0]['nombre']);
                }

                $canciones[] = [
                    'titulo'      => $titulo,
                    'artistas'    => $artistas,
                    'album'       => $td['albumOfTrack']['name'] ?? 'Álbum desconocido',
                    'cover'       => $td['albumOfTrack']['coverArt']['sources'][0]['url'] ?? null,
                    'duracion'    => gmdate('i:s', (int) ($durMs / 1000)), // milisegundos → MM:SS
                    'shareUrl'    => $td['albumOfTrack']['sharingInfo']['shareUrl'] ?? null,
                    'preview_url' => $previewUrl,
                ];
            }
        }

        return response()->json([
            'query'     => $request->input('q'),
            'canciones' => $canciones,
        ]);
    }

    /**
     * Obtiene playlists destacadas de Spotify para la pantalla de inicio.
     * Busca "top 50" para obtener las playlists globales más populares.
     *
     * Si falla (API caída, clave inválida), devuelve array vacío para que
     * la home se muestre sin esa sección en lugar de romper la página.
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
            // Array vacío: la home se muestra sin la sección de Spotify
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
                    // Construimos la URL pública a partir del URI de Spotify (spotify:playlist:ID → /playlist/ID)
                    'shareUrl'    => isset($d['uri'])
                        ? 'https://open.spotify.com/playlist/' . Str::after($d['uri'], 'spotify:playlist:')
                        : null,
                ];
            }
        }

        return response()->json($playlists);
    }

    /**
     * Busca un preview de 30s en Deezer para enriquecer resultados de Spotify.
     *
     * Deezer ofrece una API pública REST completamente gratuita y sin autenticación
     * que devuelve previews para casi todo su catálogo. La usamos como fallback
     * cuando Spotify no proporciona preview_url (situación frecuente desde 2023).
     *
     * @param  string $titulo   Título de la canción
     * @param  string $artista  Nombre del artista principal
     * @return string|null      URL del preview o null si no se encuentra
     */
    private function buscarPreviewDeezer(string $titulo, string $artista): ?string
    {
        try {
            $response = Http::timeout(5) // timeout corto para no ralentizar la respuesta principal
                ->get('https://api.deezer.com/search', [
                    'q'     => $titulo . ' ' . $artista,
                    'limit' => 3, // 3 resultados es suficiente para encontrar el preview
                ]);

            if ($response->failed()) {
                return null;
            }

            $data = $response->json();
            if (isset($data['data']) && is_array($data['data'])) {
                foreach ($data['data'] as $track) {
                    if (! empty($track['preview'])) {
                        return $track['preview']; // devolvemos el primero que tenga preview
                    }
                }
            }
        } catch (\Throwable $e) {
            // No rompemos la respuesta principal si Deezer falla; simplemente no hay preview
            \Log::warning('Deezer enrichment failed: ' . $e->getMessage());
        }

        return null;
    }
}
