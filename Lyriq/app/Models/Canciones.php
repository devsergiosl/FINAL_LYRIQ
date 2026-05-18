<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Canciones extends Model
{
    use HasFactory;

    protected $table = 'canciones';

    protected $fillable = ['titulo', 'album', 'artista_id', 'genero_id', 'anio_lanzamiento', 'duracion', 'numero_reproducciones', 'preview_url'];

    public function genero()
    {
        return $this->belongsTo(Genero::class, 'genero_id');
    }

    public function artista()
    {
        return $this->belongsTo(Artistas::class, 'artista_id', 'id'); 
    }
}
