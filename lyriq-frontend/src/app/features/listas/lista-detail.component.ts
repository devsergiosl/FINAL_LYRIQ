import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ListasService } from '../../core/services/listas.service';
import { PlayerService } from '../../core/services/player.service';
import { AuthService } from '../../core/services/auth.service';
import { SpotifyService } from '../../core/services/spotify.service'; // <-- Cambiado al tuyo real
import { ListaReproduccion } from '../../core/models/models';

@Component({
  selector: 'app-lista-detail',
  standalone: true,
  imports: [RouterLink],
  providers: [SpotifyService],
  template: `
    @if (lista(); as l) {
      <div class="page">
        <div class="hero">
          <div class="hero-cover">🎵</div>
          <div class="hero-info">
            <span class="hero-label">Lista de reproducción</span>
            <h1>{{ l.nombre_lista }}</h1>
            <div class="hero-sub">
              {{ l.canciones?.length || 0 }} canciones · {{ l.privacidad }}
            </div>
          </div>
        </div>

        <div class="actions-row">
          @if ((l.canciones?.length ?? 0) > 0) {
            <button class="btn" (click)="playAll()">▶ Reproducir todo</button>
            <button 
              class="btn btn-spotify" 
              [disabled]="exportandoSpotify()" 
              (click)="exportarASpotify(l)">
              @if (exportandoSpotify()) {
                ⏳ Exportando...
              } @else {
                 Exportar a Spotify
              }
            </button>
          }
          @if (esPropia()) {
            <a class="btn btn-ghost" [routerLink]="['/mis-listas', l.id, 'editar']">Editar lista</a>
            <button class="btn btn-danger" (click)="del()">Eliminar lista</button>
          }
        </div>

        @if ((l.canciones?.length ?? 0) === 0) {
          <p class="muted">Esta lista está vacía. Añade canciones desde el listado de canciones.</p>
        } @else {
          <table>
            <thead>
              <tr>
                <th style="width:40px">#</th>
                <th style="width:50px"></th>
                <th>Título</th>
                <th>Artista</th>
                <th>Duración</th>
                @if (esPropia()) { <th></th> }
              </tr>
            </thead>
            <tbody>
              @for (c of l.canciones; track c.id; let i = $index) {
                <tr>
                  <td>{{ i + 1 }}</td>
                  <td>
                    <button class="play-btn" (click)="playFrom(i)">▶</button>
                  </td>
                  <td><strong>{{ c.titulo }}</strong></td>
                  <td>{{ c.artista?.nombre || '—' }}</td>
                  <td>{{ c.duracion }}</td>
                  @if (esPropia()) {
                    <td>
                      <button class="btn btn-ghost btn-sm" (click)="quitar(c.id)">Quitar</button>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    }
  `,
  styles: [`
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
    }
    .hero-info { flex: 1; }
    .hero-label {
      text-transform: uppercase;
      font-size: 12px;
      color: var(--text-dim);
    }
    .hero h1 { font-size: 48px; margin: 8px 0 12px; }
    .hero-sub { color: var(--text-dim); font-size: 14px; }
    .actions-row {
      display: flex;
      gap: 12px;
      margin-bottom: 24px;
    }
    .play-btn {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--accent);
      color: #000;
      font-size: 12px;
    }
    .btn-sm { padding: 6px 12px; font-size: 12px; }
    .muted { color: var(--text-dim); }

    .btn-spotify {
      background-color: #1DB954;
      color: #fff;
      font-weight: bold;
      border: none;
      transition: background-color 0.2s ease;
    }
    .btn-spotify:hover:not(:disabled) {
      background-color: #1ed760;
      cursor: pointer;
    }
    .btn-spotify:disabled {
      background-color: #555;
      opacity: 0.7;
    }
  `],
})
export class ListaDetailComponent implements OnInit {
  private svc = inject(ListasService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private player = inject(PlayerService);
  private auth = inject(AuthService);
  private spotifySvc = inject(SpotifyService); // <-- Inyectamos tu servicio real

  lista = signal<ListaReproduccion | null>(null);
  exportandoSpotify = signal<boolean>(false);

  esPropia = computed<boolean>(() => {
    const l = this.lista();
    const u = this.auth.user();
    return !!l && !!u && l.usuario_id === u.id;
  });

  ngOnInit() {
    this.load();
  }

  private load() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.svc.get(id).subscribe(l => this.lista.set(l));
  }

  playAll() {
    const canciones = this.lista()?.canciones || [];
    if (canciones.length > 0) this.player.playQueue(canciones, 0);
  }

  playFrom(index: number) {
    const canciones = this.lista()?.canciones || [];
    if (canciones.length > 0) this.player.playQueue(canciones, index);
  }

  exportarASpotify(listaActual: ListaReproduccion) {
    this.exportandoSpotify.set(true);

    this.spotifySvc.exportarLista(listaActual).subscribe({
      next: (res) => {
        this.exportandoSpotify.set(false);
        if (res.success && res.url) {
          window.open(res.url, '_blank');
        } else {
          alert('El servidor no pudo procesar la lista correctamente.');
        }
      },
      error: (err) => {
        this.exportandoSpotify.set(false);
        alert('Hubo un error al exportar la lista a Spotify');
        console.error(err);
      }
    });
  }

  quitar(cancionId: number) {
    const l = this.lista();
    if (!l) return;
    if (!confirm('¿Quitar esta canción de la lista?')) return;
    this.svc.quitarCancion(l.id, cancionId).subscribe(() => this.load());
  }

  del() {
    const l = this.lista();
    if (!l) return;
    if (!confirm(`¿Eliminar la lista "${l.nombre_lista}"?`)) return;
    this.svc.delete(l.id).subscribe(() => this.router.navigate(['/mis-listas']));
  }
}