<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ListaReproduccion;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ListasApiController extends Controller
{
    public function misListas(Request $request)
    {
        return ListaReproduccion::with('canciones.artista')
            ->where('usuario_id', $request->user()->id)
            ->get();
    }

    /**
     * Lista pública: devuelve todas las listas de reproducción marcadas como "público".
     * No requiere autenticación.
     */
    public function publicas()
    {
        return ListaReproduccion::with('canciones.artista')
            ->where('privacidad', 'público')
            ->orderBy('created_at', 'desc')
            ->limit(20)
            ->get();
    }

    public function show(ListaReproduccion $lista, Request $request)
    {
        // Privadas solo para su dueño
        if ($lista->privacidad === 'privado' && $lista->usuario_id !== optional($request->user())->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }
        return $lista->load('canciones.artista', 'canciones.genero');
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nombre_lista' => 'required|string|max:255',
            'privacidad'   => 'required|in:público,privado',
        ]);

        $lista = ListaReproduccion::create([
            'nombre_lista' => $data['nombre_lista'],
            'privacidad'   => $data['privacidad'],
            'usuario_id'   => $request->user()->id,
        ]);

        return response()->json($lista, 201);
    }

    public function update(Request $request, ListaReproduccion $lista)
    {
        if ($lista->usuario_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }
        $data = $request->validate([
            'nombre_lista' => 'sometimes|required|string|max:255',
            'privacidad'   => 'sometimes|required|in:público,privado',
        ]);
        $lista->update($data);
        return response()->json($lista);
    }

    public function destroy(Request $request, ListaReproduccion $lista)
    {
        if ($lista->usuario_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }
        $lista->delete();
        return response()->json(['message' => 'Lista eliminada']);
    }

    public function agregarCancion(Request $request, ListaReproduccion $lista)
    {
        if ($lista->usuario_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }
        $data = $request->validate([
            'cancion_id' => 'required|exists:canciones,id',
        ]);
        $lista->canciones()->syncWithoutDetaching([$data['cancion_id']]);
        return response()->json($lista->load('canciones.artista'));
    }

    public function quitarCancion(Request $request, ListaReproduccion $lista, $cancionId)
    {
        if ($lista->usuario_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }
        $lista->canciones()->detach($cancionId);
        return response()->json(['message' => 'Canción eliminada de la lista']);
    }
}
