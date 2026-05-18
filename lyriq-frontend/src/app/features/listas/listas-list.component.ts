import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ListasService } from '../../core/services/listas.service';
import { ListaReproduccion } from '../../core/models/models';

@Component({
  selector: 'app-listas-list',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Mis listas</h1>
        <a class="btn" routerLink="/mis-listas/nueva">+ Nueva lista</a>
      </div>

      @if (loading()) {
        <p class="muted">Cargando…</p>
      } @else if (listas().length === 0) {
        <p class="muted">Aún no tienes listas. Crea la primera.</p>
      } @else {
        <div class="card-grid">
          @for (l of listas(); track l.id) {
            <div class="card" [routerLink]="['/mis-listas', l.id]">
              <div class="card-icon">🎵</div>
              <div class="card-title">{{ l.nombre_lista }}</div>
              <div class="card-subtitle">
                {{ l.canciones?.length || 0 }} canciones · {{ l.privacidad }}
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .muted { color: var(--text-dim); }
    .card-icon {
      width: 100%;
      aspect-ratio: 1;
      background: linear-gradient(135deg, #c084fc, #a855f7);
      border-radius: 6px;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48px;
    }
  `],
})
export class ListasListComponent implements OnInit {
  private svc = inject(ListasService);

  listas = signal<ListaReproduccion[]>([]);
  loading = signal(false);

  ngOnInit() {
    this.loading.set(true);
    this.svc.misListas().subscribe({
      next: (r) => { this.listas.set(r); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
