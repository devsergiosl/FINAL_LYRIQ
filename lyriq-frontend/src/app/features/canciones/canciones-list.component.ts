import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CancionesService } from '../../core/services/canciones.service';
import { ListasService } from '../../core/services/listas.service';
import { PlayerService } from '../../core/services/player.service';
import { AuthService } from '../../core/services/auth.service';
import { Cancion, ListaReproduccion } from '../../core/models/models';

@Component({
  selector: 'app-canciones-list',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Canciones</h1>
        @if (auth.isAdmin()) {
          <a class="btn" routerLink="/canciones/nueva">+ Nueva canción</a>
        }
      </div>

      <div class="search-row">
        <input
          type="text"
          placeholder="Buscar por título…"
          [(ngModel)]="searchQuery"
          (input)="onSearchInput()"
        />
        @if (searchQuery()) {
          <button class="btn btn-ghost" (click)="clearSearch()">Limpiar</button>
        }
      </div>

      @if (loading()) {
        <p class="muted">Cargando…</p>
      } @else if (canciones().length === 0) {
        <p class="muted">No hay canciones.</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th style="width:50px"></th>
              <th>Título</th>
              <th>Artista</th>
              <th>Álbum</th>
              <th>Género</th>
              <th>Duración</th>
              @if (auth.isAuthenticated()) {
                <th>Acciones</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (c of canciones(); track c.id; let i = $index) {
              <tr>
                <td>
                  <button class="play-btn" (click)="playFromList(i)" title="Reproducir">▶</button>
                </td>
                <td><a [routerLink]="['/canciones', c.id]" class="song-link">{{ c.titulo }}</a></td>
                <td>{{ c.artista?.nombre || '—' }}</td>
                <td>{{ c.album || '—' }}</td>
                <td>{{ c.genero?.nombre || '—' }}</td>
                <td>{{ c.duracion }}</td>
                @if (auth.isAuthenticated()) {
                  <td class="actions">
                    @if (listas().length > 0) {
                      <select #listaSelect class="add-select" (change)="addToList(c.id, listaSelect)">
                        <option value="">+ Añadir a lista</option>
                        @for (l of listas(); track l.id) {
                          <option [value]="l.id">{{ l.nombre_lista }}</option>
                        }
                      </select>
                    }
                    @if (auth.isAdmin()) {
                      <a class="btn btn-ghost btn-sm" [routerLink]="['/canciones', c.id, 'editar']">Editar</a>
                      <button class="btn btn-danger btn-sm" (click)="del(c)">Eliminar</button>
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>

        <!-- Paginación (solo si no estamos en modo búsqueda) -->
        @if (!searchActive()) {
          <div class="pagination">
            <button class="btn btn-ghost" [disabled]="currentPage() <= 1" (click)="goPage(currentPage() - 1)">
              ← Anterior
            </button>
            <span class="page-info">Página {{ currentPage() }} de {{ lastPage() }}</span>
            <button class="btn btn-ghost" [disabled]="currentPage() >= lastPage()" (click)="goPage(currentPage() + 1)">
              Siguiente →
            </button>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .search-row {
      display: flex;
      gap: 12px;
      margin-bottom: 24px;
    }
    .search-row input { flex: 1; max-width: 400px; }
    .play-btn {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--accent);
      color: #000;
      font-size: 12px;
    }
    .play-btn:hover { background: var(--accent-hover); }
    .actions {
      display: flex;
      gap: 6px;
      align-items: center;
      flex-wrap: wrap;
    }
    .btn-sm {
      padding: 6px 12px;
      font-size: 12px;
    }
    .add-select {
      padding: 6px 8px;
      font-size: 12px;
      width: auto;
    }
    .pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 16px;
      margin-top: 24px;
    }
    .page-info { color: var(--text-dim); font-size: 14px; }
    .muted { color: var(--text-dim); }
    .song-link {
      font-weight: 600;
      color: var(--text);
    }
    .song-link:hover {
      color: var(--accent);
    }
  `],
})
export class CancionesListComponent implements OnInit {
  private cancionesSvc = inject(CancionesService);
  private listasSvc = inject(ListasService);
  protected player = inject(PlayerService);
  protected auth = inject(AuthService);
  private router = inject(Router);

  canciones = signal<Cancion[]>([]);
  listas = signal<ListaReproduccion[]>([]);
  loading = signal(false);
  currentPage = signal(1);
  lastPage = signal(1);
  searchQuery = signal('');
  searchActive = signal(false);
  private searchDebounce: ReturnType<typeof setTimeout> | null = null;

  ngOnInit() {
    this.load(1);
    if (this.auth.isAuthenticated()) {
      this.listasSvc.misListas().subscribe(l => this.listas.set(l));
    }
  }

  load(page: number) {
    this.loading.set(true);
    this.searchActive.set(false);
    this.cancionesSvc.list(page, 15).subscribe({
      next: (res) => {
        this.canciones.set(res.data);
        this.currentPage.set(res.current_page);
        this.lastPage.set(res.last_page);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  goPage(p: number) {
    if (p < 1 || p > this.lastPage()) return;
    this.load(p);
  }

  onSearchInput() {
    if (this.searchDebounce) clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => {
      const q = this.searchQuery().trim();
      if (!q) { this.load(1); return; }
      this.loading.set(true);
      this.searchActive.set(true);
      this.cancionesSvc.buscar(q).subscribe({
        next: (res) => {
          this.canciones.set(res);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
    }, 350);
  }

  clearSearch() {
    this.searchQuery.set('');
    this.load(1);
  }

  playFromList(index: number) {
    this.player.playQueue(this.canciones(), index);
  }

  addToList(cancionId: number, select: HTMLSelectElement) {
    const listaId = Number(select.value);
    if (!listaId) return;
    this.listasSvc.agregarCancion(listaId, cancionId).subscribe({
      next: () => {
        select.value = '';
        alert('Añadida a la lista');
      },
      error: () => alert('Error al añadir'),
    });
  }

  del(c: Cancion) {
    if (!confirm(`¿Eliminar "${c.titulo}"?`)) return;
    this.cancionesSvc.delete(c.id).subscribe({
      next: () => this.load(this.currentPage()),
      error: () => alert('Error al eliminar'),
    });
  }
}
