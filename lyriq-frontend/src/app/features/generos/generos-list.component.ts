import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GenerosService } from '../../core/services/generos.service';
import { AuthService } from '../../core/services/auth.service';
import { Genero } from '../../core/models/models';

@Component({
  selector: 'app-generos-list',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Géneros</h1>
        @if (auth.isAdmin()) {
          <a class="btn" routerLink="/generos/nuevo">+ Nuevo género</a>
        }
      </div>

      @if (loading()) {
        <p class="muted">Cargando…</p>
      } @else if (generos().length === 0) {
        <p class="muted">No hay géneros.</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Subgénero</th>
              <th>Origen</th>
              <th>Popularidad</th>
              @if (auth.isAdmin()) { <th>Acciones</th> }
            </tr>
          </thead>
          <tbody>
            @for (g of generos(); track g.id) {
              <tr>
                <td><strong>{{ g.nombre }}</strong></td>
                <td>{{ g.subgenero || '—' }}</td>
                <td>{{ g.origen || '—' }}</td>
                <td>{{ g.popularidad ?? '—' }}</td>
                @if (auth.isAdmin()) {
                  <td class="actions">
                    <a class="btn btn-ghost btn-sm" [routerLink]="['/generos', g.id, 'editar']">Editar</a>
                    <button class="btn btn-danger btn-sm" (click)="del(g)">Eliminar</button>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: [`
    .muted { color: var(--text-dim); }
    .actions { display: flex; gap: 6px; }
    .btn-sm { padding: 6px 12px; font-size: 12px; }
  `],
})
export class GenerosListComponent implements OnInit {
  private svc = inject(GenerosService);
  protected auth = inject(AuthService);

  generos = signal<Genero[]>([]);
  loading = signal(false);

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.svc.list().subscribe({
      next: (r) => { this.generos.set(r); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  del(g: Genero) {
    if (!confirm(`¿Eliminar "${g.nombre}"?`)) return;
    this.svc.delete(g.id).subscribe({
      next: () => this.load(),
      error: () => alert('Error al eliminar'),
    });
  }
}
