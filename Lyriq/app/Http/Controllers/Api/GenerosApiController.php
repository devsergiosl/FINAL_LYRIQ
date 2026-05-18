<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Genero;
use Illuminate\Http\Request;

class GenerosApiController extends Controller
{
    public function index()
    {
        return Genero::all();
    }

    public function show(Genero $genero)
    {
        return $genero;
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nombre'      => 'required|string|max:255',
            'descripcion' => 'nullable|string',
            'subgenero'   => 'nullable|string|max:255',
            'origen'      => 'nullable|string|max:255',
            'popularidad' => 'nullable|integer|min:0|max:100',
        ]);

        return response()->json(Genero::create($data), 201);
    }

    public function update(Request $request, Genero $genero)
    {
        $data = $request->validate([
            'nombre'      => 'sometimes|required|string|max:255',
            'descripcion' => 'nullable|string',
            'subgenero'   => 'nullable|string|max:255',
            'origen'      => 'nullable|string|max:255',
            'popularidad' => 'nullable|integer|min:0|max:100',
        ]);

        $genero->update($data);
        return response()->json($genero);
    }

    public function destroy(Genero $genero)
    {
        $genero->delete();
        return response()->json(['message' => 'Género eliminado']);
    }
}
