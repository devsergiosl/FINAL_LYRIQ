<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ListaReproduccion extends Model
{
    use HasFactory;

    protected $table = 'listas_de_reproduccion';

    protected $fillable = ['nombre_lista', 'usuario_id', 'fecha_creacion', 'privacidad'];

    public function usuarios()
    {
        return $this->belongsTo(Usuarios::class, 'usuario_id', 'id');
    }
    public function canciones()
    {
        return $this->belongsToMany(Canciones::class, 'cancion_lista', 'lista_id', 'cancion_id');
    }

}
