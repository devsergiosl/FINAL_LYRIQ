<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Artistas extends Model
{
    use HasFactory;

    protected $table = 'artistas';

    protected $primaryKey = 'id';

    protected $fillable = ['nombre', 'nacionalidad', 'genero_id', 'discografica', 'numero_albumes', 'seguidores', 'anos_activo'];

    public function genero()
    {
        return $this->belongsTo(Genero::class, 'genero_id');
    }

    public function setDiscograficaAttribute($value)
    {
        $this->attributes['discografica'] = $value ?: 'Desconocida';
    }
}	