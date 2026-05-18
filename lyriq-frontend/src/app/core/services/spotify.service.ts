import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ListaReproduccion } from '../models/models';

export interface SpotifyArtista {
  nombre: string;
  url: string | null;
}

export interface SpotifyCancion {
  titulo: string;
  artistas: SpotifyArtista[];
  album: string;
  cover: string | null;
  duracion: string;
  shareUrl: string | null;
  preview_url: string | null;
}

export interface SpotifyBusquedaResponse {
  query: string;
  canciones: SpotifyCancion[];
}

export interface SpotifyPlaylist {
  nombre: string;
  descripcion: string | null;
  cover: string | null;
  shareUrl: string | null;
}

export interface SpotifyExportResponse {
  success: boolean;
  url: string;       // El enlace de la lista creada en Spotify
  mensaje?: string;  // Por si quieres devolver info de canciones que no se encontraron
}

export class SpotifyService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/spotify`;

  buscar(q: string): Observable<SpotifyBusquedaResponse> {
    const params = new HttpParams().set('q', q);
    return this.http.get<SpotifyBusquedaResponse>(`${this.base}/buscar`, { params });
  }

  destacadas(): Observable<SpotifyPlaylist[]> {
    return this.http.get<SpotifyPlaylist[]>(`${this.base}/destacadas`);
  }

  /**
   * NUEVO MÉTODO: Envía la lista de tu app al backend para mapear
   * las canciones y crear la playlist en Spotify.
   */
  exportarLista(lista: ListaReproduccion): Observable<SpotifyExportResponse> {
    // Simplificamos las canciones enviando solo lo necesario para que el backend busque
    const cancionesAProcesar = (lista.canciones || []).map(c => ({
      titulo: c.titulo,
      artista: c.artista?.nombre || 'Desconocido'
    }));

    const body = {
      nombre_lista: lista.nombre_lista,
      canciones: cancionesAProcesar
    };

    // Apuntamos al endpoint de tu backend encargado de la exportación (ej: /spotify/exportar)
    return this.http.post<SpotifyExportResponse>(`${this.base}/exportar`, body);
  }
}

/*@Injectable({ providedIn: 'root' })
export class SpotifyService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/spotify`;

  buscar(q: string): Observable<SpotifyBusquedaResponse> {
    const params = new HttpParams().set('q', q);
    return this.http.get<SpotifyBusquedaResponse>(`${this.base}/buscar`, { params });
  }

  destacadas(): Observable<SpotifyPlaylist[]> {
    return this.http.get<SpotifyPlaylist[]>(`${this.base}/destacadas`);
  }
}*/
