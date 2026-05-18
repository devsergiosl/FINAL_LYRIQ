<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EsAdministradorApi
{
    /**
     * Permite el paso únicamente a usuarios autenticados con rol = 'admin'.
     * A diferencia de EsAdministrador (que hace redirect), aquí devolvemos
     * respuestas JSON apropiadas para una API REST.
     */
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'No autenticado'], 401);
        }

        if ($user->rol !== 'admin') {
            return response()->json(['message' => 'Solo los administradores pueden realizar esta acción'], 403);
        }

        return $next($request);
    }
}
