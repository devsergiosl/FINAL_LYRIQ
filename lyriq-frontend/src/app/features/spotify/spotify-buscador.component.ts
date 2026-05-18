import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SpotifyService, SpotifyCancion, SpotifyPlaylist } from '../../core/services/spotify.service';
import { PlayerService } from '../../core/services/player.service';
import { CancionesService } from '../../core/services/canciones.service';
import { AuthService } from '../../core/services/auth.service';
import { Cancion } from '../../core/models/models';

// Estado de importación por índice de resultado
type ImportStatus = 'idle' | 'importing' | 'imported' | 'existed' | 'error';

@Component({
  selector: 'app-spotify-buscador',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="page">
      <h1>Buscar en Spotify</h1>
      <p class="muted">Encuentra canciones en el catálogo de Spotify a través de RapidAPI.</p>

      <div class="search-box">
        <input
          type="text"
          placeholder="Escribe el nombre de una canción o artista…"
          [(ngModel)]="query"
          (keyup.enter)="buscar()"
        />
        <button class="btn" (click)="buscar()" [disabled]="loading() || query().length < 2">
          {{ loading() ? 'Buscando…' : 'Buscar' }}
        </button>
      </div>

      @if (errorMsg(); as msg) {
        <div class="alert">{{ msg }}</div>
      }

      <!-- Resultados de búsqueda -->
      @if (resultados().length > 0) {
        <h2 style="margin-top:32px">Resultados para "{{ ultimaQuery() }}"</h2>
        <div class="card-grid">
          @for (c of resultados(); track $index) {
            <div class="track-card">
              @if (c.cover) {
                <img [src]="c.cover" [alt]="c.titulo" class="cover" />
              } @else {
                <div class="cover-placeholder">🎵</div>
              }
              <div class="track-info">
                <div class="track-title" [title]="c.titulo">{{ c.titulo }}</div>
                <div class="track-artists">
                  @for (a of c.artistas; track a.nombre; let last = $last) {
                    @if (a.url) {
                      <a [href]="a.url" target="_blank" rel="noopener">{{ a.nombre }}</a>
                    } @else {
                      <span>{{ a.nombre }}</span>
                    }{{ last ? '' : ', ' }}
                  }
                </div>
                <div class="track-meta">
                  <span class="album" [title]="c.album">{{ c.album }}</span>
                  <span class="dot">·</span>
                  <span>{{ c.duracion }}</span>
                </div>
                <div class="track-actions">
                  @if (c.preview_url) {
                    <button class="btn-play-preview" (click)="reproducir(c)" title="Reproducir preview de 30s">
                      ▶ Preview
                    </button>
                  }
                  @if (auth.isAdmin()) {
                    @switch (importStatus($index)) {
                      @case ('importing') {
                        <span class="import-btn importing">⏳ Importando…</span>
                      }
                      @case ('imported') {
                        <span class="import-btn done">✓ Importada</span>
                      }
                      @case ('existed') {
                        <span class="import-btn existed">ⓘ Ya existe</span>
                      }
                      @case ('error') {
                        <button class="import-btn error" (click)="importar(c, $index)" title="Reintentar">
                          ✗ Error · Reintentar
                        </button>
                      }
                      @default {
                        <button class="import-btn" (click)="importar(c, $index)" title="Importar a la BD de Lyriq">
                          ➕ Importar
                        </button>
                      }
                    }
                  }
                  @if (c.shareUrl) {
                    <a [href]="c.shareUrl" target="_blank" rel="noopener" class="spotify-link">
                      Abrir en Spotify ↗
                    </a>
                  }
                </div>
              </div>
            </div>
          }
        </div>
      } @else if (busquedaHecha() && !loading()) {
        <p class="muted" style="margin-top:32px">No se encontraron canciones para "{{ ultimaQuery() }}".</p>
      }

      <!-- Playlists destacadas (solo si no hay búsqueda activa) -->
      @if (!busquedaHecha() && playlists().length > 0) {
        <h2 style="margin-top:32px">Playlists destacadas</h2>
        <div class="playlist-grid">
          @for (p of playlists(); track p.nombre) {
            <a
              class="playlist-card"
              [href]="p.shareUrl"
              target="_blank"
              rel="noopener"
            >
              @if (p.cover) {
                <img [src]="p.cover" [alt]="p.nombre" class="playlist-cover" />
              } @else {
                <div class="playlist-cover-placeholder">🎧</div>
              }
              <div class="playlist-name">{{ p.nombre }}</div>
              @if (p.descripcion) {
                <div class="playlist-desc" [innerHTML]="p.descripcion"></div>
              }
            </a>
          }
        </div>
      }

      @if (loadingPlaylists()) {
        <p class="muted">Cargando playlists destacadas…</p>
      }
    </div>
  `,
  styles: [`
    .muted { color: var(--text-dim); }

    .search-box {
      display: flex;
      gap: 12px;
      max-width: 600px;
      margin: 24px 0;
    }
    .search-box input { flex: 1; }

    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 16px;
      margin-top: 16px;
    }

    .track-card {
      background: var(--bg-elev);
      border-radius: 8px;
      padding: 12px;
      display: flex;
      gap: 12px;
      transition: background .15s;
    }
    .track-card:hover { background: var(--bg-elev-2); }

    .cover, .cover-placeholder {
      width: 80px;
      height: 80px;
      border-radius: 4px;
      flex-shrink: 0;
      object-fit: cover;
    }
    .cover-placeholder {
      background: linear-gradient(135deg, #c084fc, #a855f7);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32px;
    }

    .track-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .track-title {
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .track-artists {
      color: var(--text-dim);
      font-size: 13px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .track-artists a { color: var(--text-dim); }
    .track-artists a:hover { color: var(--accent); }

    .track-meta {
      color: var(--text-dim);
      font-size: 12px;
      display: flex;
      gap: 6px;
      align-items: center;
      margin-top: 2px;
    }
    .album {
      max-width: 140px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .dot { opacity: 0.5; }

    .spotify-link {
      color: var(--accent);
      font-size: 12px;
      align-self: flex-start;
    }
    .spotify-link:hover { color: var(--accent-hover); }

    .track-actions {
      display: flex;
      gap: 12px;
      align-items: center;
      margin-top: 6px;
      flex-wrap: wrap;
    }
    .btn-play-preview {
      background: var(--accent);
      color: #000;
      font-size: 11px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
    }
    .btn-play-preview:hover {
      background: var(--accent-hover);
    }

    /* Botón importar y sus estados */
    .import-btn {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text);
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
      border: 1px solid rgba(255, 255, 255, 0.1);
      transition: background .15s;
    }
    .import-btn:hover {
      background: rgba(255, 255, 255, 0.15);
    }
    .import-btn.importing {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-dim);
      cursor: default;
    }
    .import-btn.done {
      background: rgba(29, 185, 84, 0.2);
      color: var(--accent);
      border-color: var(--accent);
      cursor: default;
    }
    .import-btn.existed {
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-dim);
      cursor: default;
    }
    .import-btn.error {
      background: rgba(226, 33, 52, 0.2);
      color: #ff8b96;
      border-color: var(--danger);
    }

    /* Playlists */
    .playlist-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 20px;
      margin-top: 16px;
    }
    .playlist-card {
      background: var(--bg-elev);
      border-radius: 8px;
      padding: 16px;
      transition: background .15s;
      display: block;
      color: inherit;
    }
    .playlist-card:hover { background: var(--bg-elev-2); color: inherit; }
    .playlist-cover, .playlist-cover-placeholder {
      width: 100%;
      aspect-ratio: 1;
      border-radius: 6px;
      object-fit: cover;
      margin-bottom: 12px;
    }
    .playlist-cover-placeholder {
      background: linear-gradient(135deg, #c084fc, #a855f7);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48px;
    }
    .playlist-name {
      font-weight: 600;
      font-size: 14px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .playlist-desc {
      color: var(--text-dim);
      font-size: 12px;
      margin-top: 4px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `],
})
export class SpotifyBuscadorComponent implements OnInit {
  private svc = inject(SpotifyService);
  private player = inject(PlayerService);
  private cancionesSvc = inject(CancionesService);
  protected auth = inject(AuthService);

  query = signal('');
  ultimaQuery = signal('');
  resultados = signal<SpotifyCancion[]>([]);
  playlists = signal<SpotifyPlaylist[]>([]);
  loading = signal(false);
  loadingPlaylists = signal(false);
  busquedaHecha = signal(false);
  errorMsg = signal<string | null>(null);

  /**
   * Estado de importación por índice de resultado.
   * Se resetea cada vez que cambian los resultados (nueva búsqueda).
   */
  private importStates = signal<Map<number, ImportStatus>>(new Map());

  importStatus(index: number): ImportStatus {
    return this.importStates().get(index) ?? 'idle';
  }

  ngOnInit() {
    this.cargarDestacadas();
  }

  /**
   * Reproduce un resultado de Spotify usando su preview_url.
   * Como el PlayerService trabaja con `Cancion` de Lyriq, construimos un
   * objeto "fake" con los campos mínimos para que el reproductor pueda
   * mostrarlo y reproducir.
   */
  reproducir(c: SpotifyCancion) {
    if (!c.preview_url) return;
    const fake: Cancion = {
      id: -1, // id negativo para indicar que es virtual (no está en BD)
      titulo: c.titulo,
      artista_id: 0,
      genero_id: 0,
      duracion: c.duracion,
      preview_url: c.preview_url,
      artista: c.artistas.length > 0
        ? { id: 0, nombre: c.artistas[0].nombre, genero_id: 0 } as any
        : undefined,
    };
    this.player.playSingle(fake);
  }

  buscar() {
    const q = this.query().trim();
    if (q.length < 2) return;

    this.loading.set(true);
    this.errorMsg.set(null);
    this.ultimaQuery.set(q);
    this.importStates.set(new Map()); // resetear estados de importación

    this.svc.buscar(q).subscribe({
      next: (res) => {
        this.resultados.set(res.canciones);
        this.busquedaHecha.set(true);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(
          err?.error?.message || 'Error al buscar en Spotify. Comprueba que RAPIDAPI_KEY está configurada.'
        );
      },
    });
  }

  /**
   * Importa una canción de Spotify a la BD de Lyriq.
   * Solo accesible para admins (el botón se oculta para otros usuarios,
   * y el backend lo valida con middleware admin.api).
   */
  importar(c: SpotifyCancion, index: number) {
    this.setImportStatus(index, 'importing');

    const payload = {
      titulo:      c.titulo,
      artista:     c.artistas[0]?.nombre ?? 'Desconocido',
      album:       c.album,
      duracion:    c.duracion,
      preview_url: c.preview_url,
      anio:        null,
    };

    this.cancionesSvc.importarDesdeSpotify(payload).subscribe({
      next: (res) => {
        this.setImportStatus(index, res.created ? 'imported' : 'existed');
      },
      error: () => {
        this.setImportStatus(index, 'error');
      },
    });
  }

  private setImportStatus(index: number, status: ImportStatus) {
    this.importStates.update(m => {
      const next = new Map(m);
      next.set(index, status);
      return next;
    });
  }

  private cargarDestacadas() {
    this.loadingPlaylists.set(true);
    this.svc.destacadas().subscribe({
      next: (res) => {
        this.playlists.set(res);
        this.loadingPlaylists.set(false);
      },
      error: () => this.loadingPlaylists.set(false),
    });
  }
}
