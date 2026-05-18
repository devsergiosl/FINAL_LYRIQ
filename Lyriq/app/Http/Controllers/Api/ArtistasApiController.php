<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Artistas;
use Illuminate\Http\Request;

class ArtistasApiController extends Controller
{
    public function index()
    {
        return Artistas::with('genero')->get();
    }

    public function show(Artistas $artista)
    {
        return $artista->load('genero');
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nombre'         => 'required|string|max:255',
            'nacionalidad'   => 'nullable|string|max:100',
            'genero_id'      => 'required|exists:generos,id',
            'discografica'   => 'nullable|string|max:255',
            'numero_albumes' => 'nullable|integer|min:0',
            'seguidores'     => 'nullable|integer|min:0',
            'anos_activo'    => 'nullable|integer|min:0',
        ]);

        $artista = Artistas::create($data);
        return response()->json($artista->load('genero'), 201);
    }

    public function update(Request $request, Artistas $artista)
    {
        $data = $request->validate([
            'nombre'         => 'sometimes|required|string|max:255',
            'nacionalidad'   => 'nullable|string|max:100',
            'genero_id'      => 'sometimes|required|exists:generos,id',
            'discografica'   => 'nullable|string|max:255',
            'numero_albumes' => 'nullable|integer|min:0',
            'seguidores'     => 'nullable|integer|min:0',
            'anos_activo'    => 'nullable|integer|min:0',
        ]);

        $artista->update($data);
        return response()->json($artista->load('genero'));
    }

    public function destroy(Artistas $artista)
    {
        $artista->delete();
        return response()->json(['message' => 'Artista eliminado']);
    }
}
