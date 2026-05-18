import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CancionesService } from '../../core/services/canciones.service';
import { PlayerService } from '../../core/services/player.service';
import { AuthService } from '../../core/services/auth.service';
import { Cancion } from '../../core/models/models';

@Component({
  selector: 'app-cancion-detail',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (loading()) {
      <div class="page"><p class="muted">Cargando…</p></div>
    } @else if (cancion()) {
      @if (cancion(); as c) {
      <div class="page">
        <!-- Hero -->
        <div class="hero">
          <div class="hero-cover">🎵</div>
          <div class="hero-info">
            <span class="hero-label">Canción</span>
            <h1>{{ c.titulo }}</h1>
            <div class="hero-sub">
              @if (c.artista) {
                <a [routerLink]="['/artistas', c.artista.id]" class="artist-link">
                  {{ c.artista.nombre }}
                </a>
              } @else {
                <span>Artista desconocido</span>
              }
              <span class="dot">·</span>
              <span>{{ c.album || 'Sin álbum' }}</span>
              @if (c.anio_lanzamiento) {
                <span class="dot">·</span>
                <span>{{ c.anio_lanzamiento }}</span>
              }
            </div>
          </div>
        </div>

        <!-- Acciones -->
        <div class="actions-row">
          <button class="btn" (click)="reproducir(c)">▶ Reproducir</button>
          @if (auth.isAdmin()) {
            <a class="btn btn-ghost" [routerLink]="['/canciones', c.id, 'editar']">Editar</a>
            <button class="btn btn-danger" (click)="eliminar(c)">Eliminar</button>
          }
        </div>

        <!-- Ficha de datos -->
        <section class="section">
          <h2>Información</h2>
          <div class="data-grid">
            <div class="data-row">
              <span class="data-label">Título</span>
              <span class="data-value">{{ c.titulo }}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Artista</span>
              <span class="data-value">
                @if (c.artista) {
                  <a [routerLink]="['/artistas', c.artista.id]" class="inline-link">{{ c.artista.nombre }}</a>
                } @else { — }
              </span>
            </div>
            <div class="data-row">
              <span class="data-label">Álbum</span>
              <span class="data-value">{{ c.album || '—' }}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Género</span>
              <span class="data-value">{{ c.genero?.nombre || '—' }}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Año de lanzamiento</span>
              <span class="data-value">{{ c.anio_lanzamiento || '—' }}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Duración</span>
              <span class="data-value">{{ c.duracion }}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Reproducciones</span>
              <span class="data-value">{{ formatNumber(c.numero_reproducciones) }}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Preview de Spotify</span>
              <span class="data-value">
                @if (c.preview_url) {
                  <span class="tag tag-ok">Disponible</span>
                } @else {
                  <span class="tag">No disponible</span>
                }
              </span>
            </div>
          </div>
        </section>

        <!-- Detalles del artista -->
        @if (c.artista; as a) {
          <section class="section">
            <h2>Sobre el artista</h2>
            <a class="artist-card" [routerLink]="['/artistas', a.id]">
              <div class="artist-avatar">{{ inicial(a.nombre) }}</div>
              <div class="artist-card-info">
                <div class="artist-card-name">{{ a.nombre }}</div>
                <div class="artist-card-meta">
                  {{ a.nacionalidad || '—' }}
                  @if (a.seguidores != null) {
                    <span class="dot">·</span> {{ formatNumber(a.seguidores) }} seguidores
                  }
                </div>
              </div>
              <span class="arrow">→</span>
            </a>
          </section>
        }

        <a routerLink="/canciones" class="back-link">← Volver a canciones</a>
      </div>
      }
    } @else {
      <div class="page">
        <p class="muted">No se encontró la canción.</p>
        <a routerLink="/canciones" class="back-link">← Volver a canciones</a>
      </div>
    }
  `,
  styles: [`
    .muted { color: var(--text-dim); }
    .dot { opacity: 0.5; margin: 0 2px; }

    /* Hero */
    .hero {
      display: flex;
      gap: 24px;
      align-items: flex-end;
      padding: 24px 0 32px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 24px;
    }
    .hero-cover {
      width: 180px;
      height: 180px;
      border-radius: 8px;
      background: linear-gradient(135deg, #c084fc, #a855f7);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 80px;
      flex-shrink: 0;
    }
    .hero-info { flex: 1; }
    .hero-label {
      text-transform: uppercase;
      font-size: 12px;
      color: var(--text-dim);
    }
    .hero h1 { font-size: 48px; margin: 8px 0 12px; }
    .hero-sub {
      color: var(--text-dim);
      font-size: 14px;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
    }
    .artist-link { color: var(--text); font-weight: 600; }
    .artist-link:hover { color: var(--accent); }

    .actions-row {
      display: flex;
      gap: 12px;
      margin-bottom: 32px;
    }

    .section { margin-bottom: 40px; }
    .section h2 { margin-bottom: 16px; }

    /* Ficha de datos */
    .data-grid {
      background: var(--bg-elev);
      border-radius: 8px;
      overflow: hidden;
    }
    .data-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 16px;
      border-bottom: 1px solid var(--border);
    }
    .data-row:last-child { border-bottom: none; }
    .data-label { color: var(--text-dim); font-size: 13px; }
    .data-value { font-weight: 500; }
    .inline-link { color: var(--accent); }

    .tag {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 4px;
      background: rgba(255,255,255,0.08);
      color: var(--text-dim);
    }
    .tag-ok {
      background: rgba(29,185,84,0.2);
      color: var(--accent);
    }

    /* Tarjeta de artista */
    .artist-card {
      display: flex;
      align-items: center;
      gap: 16px;
      background: var(--bg-elev);
      border-radius: 8px;
      padding: 16px;
      transition: background .15s;
      color: inherit;
    }
    .artist-card:hover { background: var(--bg-elev-2); color: inherit; }
    .artist-avatar {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(135deg, #c084fc, #a855f7);
      color: #000;
      font-weight: 700;
      font-size: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .artist-card-info { flex: 1; }
    .artist-card-name { font-weight: 600; }
    .artist-card-meta { color: var(--text-dim); font-size: 13px; }
    .arrow { color: var(--text-dim); font-size: 20px; }

    .back-link {
      color: var(--text-dim);
      font-size: 14px;
      display: inline-block;
      margin-top: 8px;
    }
    .back-link:hover { color: var(--accent); }
  `],
})
export class CancionDetailComponent implements OnInit {
  private cancionesSvc = inject(CancionesService);
  private player = inject(PlayerService);
  protected auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  cancion = signal<Cancion | null>(null);
  loading = signal(false);

  ngOnInit() {
    // Recargar cuando cambie el :id en la URL (p.ej. navegar de una canción a otra)
    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));
      if (id) this.cargar(id);
    });
  }

  private cargar(id: number) {
    this.loading.set(true);
    this.cancionesSvc.get(id).subscribe({
      next: (c) => {
        this.cancion.set(c);
        this.loading.set(false);
      },
      error: () => {
        this.cancion.set(null);
        this.loading.set(false);
      },
    });
  }

  reproducir(c: Cancion) {
    this.player.playSingle(c);
  }

  eliminar(c: Cancion) {
    if (!confirm(`¿Eliminar "${c.titulo}"?`)) return;
    this.cancionesSvc.delete(c.id).subscribe({
      next: () => this.router.navigate(['/canciones']),
      error: () => alert('Error al eliminar'),
    });
  }

  inicial(name: string): string {
    return name?.charAt(0).toUpperCase() || '?';
  }

  formatNumber(n: number | null | undefined): string {
    if (n == null) return '—';
    return n.toLocaleString('es-ES');
  }
}