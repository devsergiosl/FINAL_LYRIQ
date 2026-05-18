<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Artistas;
use App\Models\Canciones;
use App\Models\Genero;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class CancionesApiController extends Controller
{
    public function index(Request $request)
    {
        $perPage = (int) $request->query('per_page', 15);
        return Canciones::with(['artista', 'genero'])->paginate($perPage);
    }

    public function show(Canciones $cancion)
    {
        return $cancion->load(['artista', 'genero']);
    }

    public function buscar(Request $request)
    {
        $q = $request->query('q', '');
        return Canciones::with('artista')
            ->where('titulo', 'like', "%{$q}%")
            ->limit(20)
            ->get();
    }

    /**
     * Devuelve la URL del preview de 30s de Spotify para esta canción.
     * Si no está cacheada en BD, la busca en Spotify y la guarda.
     *
     * Respuesta: { preview_url: string|null, cached: bool }
     */
    public function preview(Canciones $cancion)
    {
        // 1. Si ya está cacheada, devolverla directamente
        if (! empty($cancion->preview_url)) {
            return response()->json([
                'preview_url' => $cancion->preview_url,
                'cached'      => true,
            ]);
        }

        // 2. Buscar en Spotify
        $apiKey = env('RAPIDAPI_KEY');
        if (! $apiKey) {
            return response()->json([
                'preview_url' => null,
                'cached'      => false,
                'message'     => 'RAPIDAPI_KEY no configurada',
            ], 200);
        }

        // Construir query: "titulo + nombre del artista" suele dar mejores resultados
        $query = $cancion->titulo;
        if ($cancion->artista) {
            $query .= ' ' . $cancion->artista->nombre;
        }

        try {
            $response = Http::withHeaders([
                'x-rapidapi-host' => 'spotify23.p.rapidapi.com',
                'x-rapidapi-key'  => $apiKey,
            ])->get('https://spotify23.p.rapidapi.com/search/', [
                'q'                  => $query,
                'type'               => 'tracks',
                'offset'             => 0,
                'limit'              => 5,
                'numberOfTopResults' => 5,
            ]);
        } catch (\Throwable $e) {
            \Log::warning('Spotify preview request failed: ' . $e->getMessage());
            return response()->json([
                'preview_url' => null,
                'cached'      => false,
                'message'     => 'No se pudo contactar con Spotify',
            ], 200);
        }

        if ($response->failed()) {
            return response()->json([
                'preview_url' => null,
                'cached'      => false,
                'message'     => 'Error al consultar Spotify',
            ], 200);
        }

        $data = $response->json();
        $previewUrl = null;

        // Recorre los resultados buscando el primero con preview disponible
        if (isset($data['tracks']['items']) && is_array($data['tracks']['items'])) {
            foreach ($data['tracks']['items'] as $track) {
                $td = $track['data'] ?? [];
                // El campo puede aparecer en varias rutas según versión de la API
                $candidates = [
                    $td['preview_url'] ?? null,
                    $td['playability']['audioPreview']['url'] ?? null,
                    $td['audioPreview']['url'] ?? null,
                ];
                foreach ($candidates as $c) {
                    if (! empty($c)) {
                        $previewUrl = $c;
                        break 2;
                    }
                }
            }
        }

        // 3. Cachear en BD si encontramos algo
        if ($previewUrl) {
            $cancion->preview_url = $previewUrl;
            $cancion->save();
        }

        return response()->json([
            'preview_url' => $previewUrl,
            'cached'      => false,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'titulo'           => 'required|string|max:255',
            'album'            => 'nullable|string|max:255',
            'artista_id'       => 'required|exists:artistas,id',
            'genero_id'        => 'required|exists:generos,id',
            'anio_lanzamiento' => 'nullable|integer|min:1900|max:' . date('Y'),
            'duracion'         => 'required', // formato HH:MM:SS o segundos
        ]);

        $cancion = Canciones::create($data);
        return response()->json($cancion->load(['artista', 'genero']), 201);
    }

    public function update(Request $request, Canciones $cancion)
    {
        $data = $request->validate([
            'titulo'                 => 'sometimes|required|string|max:255',
            'album'                  => 'nullable|string|max:255',
            'artista_id'             => 'sometimes|required|exists:artistas,id',
            'genero_id'              => 'sometimes|required|exists:generos,id',
            'anio_lanzamiento'       => 'nullable|integer|min:1900|max:' . date('Y'),
            'duracion'               => 'sometimes|required',
            'numero_reproducciones'  => 'sometimes|integer|min:0',
        ]);

        $cancion->update($data);
        return response()->json($cancion->load(['artista', 'genero']));
    }

    public function destroy(Canciones $cancion)
    {
        $cancion->delete();
        return response()->json(['message' => 'Canción eliminada']);
    }

    /**
     * Importa una canción desde Spotify a la BD local.
     * - Crea/reusa el artista (busca por nombre exacto).
     * - Usa o crea el género "Importado de Spotify".
     * - Evita duplicados: si ya existe una canción con mismo título y artista, la devuelve.
     *
     * Solo accesible a admins (protegido por middleware admin.api en routes/api.php).
     *
     * Body esperado:
     * {
     *   "titulo":      "string",
     *   "artista":     "string (nombre del artista principal)",
     *   "album":       "string",
     *   "duracion":    "MM:SS o HH:MM:SS",
     *   "preview_url": "string|null",
     *   "anio":        "int|null"
     * }
     */
    public function importar(Request $request)
    {
        $data = $request->validate([
            'titulo'      => 'required|string|max:255',
            'artista'     => 'required|string|max:255',
            'album'       => 'nullable|string|max:255',
            'duracion'    => 'required|string|max:20',
            'preview_url' => 'nullable|string|max:500',
            'anio'        => 'nullable|integer|min:1900|max:' . (date('Y') + 1),
        ]);

        // 1. Asegurar que existe el género "Importado de Spotify"
        $genero = Genero::firstOrCreate(
            ['nombre' => 'Importado de Spotify'],
            [
                'descripcion' => 'Canciones importadas automáticamente desde el catálogo de Spotify',
                'subgenero'   => 'Varios',
                'origen'      => 'Spotify',
                'popularidad' => 50,
            ]
        );

        // 2. Asegurar que existe el artista (búsqueda case-insensitive por nombre)
        $artista = Artistas::whereRaw('LOWER(nombre) = ?', [mb_strtolower($data['artista'])])->first();
        if (! $artista) {
            // Usamos valores por defecto (no null) porque la tabla artistas de Lyriq
            // tiene varias columnas definidas como NOT NULL.
            $artista = Artistas::create([
                'nombre'         => $data['artista'],
                'nacionalidad'   => 'Desconocida',
                'genero_id'      => $genero->id,
                'discografica'   => 'Desconocida',
                'numero_albumes' => 0,
                'seguidores'     => 0,
                'anos_activo'    => 0,
            ]);
        }

        // 3. Normalizar duración a HH:MM:SS si viene como MM:SS
        $duracion = $data['duracion'];
        if (substr_count($duracion, ':') === 1) {
            $duracion = '00:' . $duracion;
        }

        // 4. Buscar duplicado por título + artista
        $existing = Canciones::where('artista_id', $artista->id)
            ->whereRaw('LOWER(titulo) = ?', [mb_strtolower($data['titulo'])])
            ->first();

        if ($existing) {
            // Si la canción ya existe pero le falta el preview_url y nosotros lo tenemos, lo actualizamos
            if (empty($existing->preview_url) && ! empty($data['preview_url'])) {
                $existing->preview_url = $data['preview_url'];
                $existing->save();
            }
            return response()->json([
                'message'  => 'Esta canción ya existe en Lyriq',
                'created'  => false,
                'cancion'  => $existing->load(['artista', 'genero']),
            ], 200);
        }

        // 5. Crear la canción nueva
        $cancion = Canciones::create([
            'titulo'                => $data['titulo'],
            'album'                 => $data['album'] ?? 'Desconocido',
            'artista_id'            => $artista->id,
            'genero_id'             => $genero->id,
            'anio_lanzamiento'      => $data['anio'] ?? date('Y'),
            'duracion'              => $duracion,
            'preview_url'           => $data['preview_url'] ?? null,
            'numero_reproducciones' => 0,
        ]);

        return response()->json([
            'message' => 'Canción importada correctamente',
            'created' => true,
            'cancion' => $cancion->load(['artista', 'genero']),
        ], 201);
    }
}
