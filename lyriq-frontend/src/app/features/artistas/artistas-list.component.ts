import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ArtistasService } from '../../core/services/artistas.service';
import { AuthService } from '../../core/services/auth.service';
import { Artista } from '../../core/models/models';

@Component({
  selector: 'app-artistas-list',
  standalone: true,
  // DecimalPipe se importa para formatear los números de seguidores (ej: 1,000,000)
  imports: [RouterLink, DecimalPipe],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Artistas</h1>
        
        <!-- Gestión de permisos: Solo los administradores ven el botón de creación -->
        @if (auth.isAdmin()) {
          <a class="btn" routerLink="/artistas/nuevo">+ Nuevo artista</a>
        }
      </div>

      <!-- Control de estados de la UI mediante el nuevo flujo de control de Angular -->
      @if (loading()) {
        <p class="muted">Cargando…</p>
      } @else if (artistas().length === 0) {
        <p class="muted">No hay artistas.</p>
      } @else {
        <div class="card-grid">
          <!-- Directiva @for optimizada con 'track' para mejorar el rendimiento del DOM -->
          @for (a of artistas(); track a.id) {
            <div class="card">
              <div class="card-title">{{ a.nombre }}</div>
              
              <div class="card-subtitle">
                <!-- Manejo de valores nulos o vacíos con el operador OR (||) -->
                {{ a.nacionalidad || '—' }} · {{ a.genero?.nombre || '—' }}
              </div>

              @if (a.seguidores != null) {
                <!-- Uso del DecimalPipe para mostrar seguidores con separadores de miles -->
                <div class="card-subtitle">{{ a.seguidores | number }} seguidores</div>
              }

              <!-- Acciones restringidas: Solo visibles para usuarios con rol admin -->
              @if (auth.isAdmin()) {
                <div class="card-actions">
                  <!-- Navegación dinámica pasando el ID del artista en la ruta -->
                  <a class="btn btn-ghost btn-sm" [routerLink]="['/artistas', a.id, 'editar']">Editar</a>
                  
                  <!-- Evento de eliminación -->
                  <button class="btn btn-danger btn-sm" (click)="del(a)">Eliminar</button>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .muted { color: var(--text-dim); }
    .card-actions {
      display: flex;
      gap: 6px;
      margin-top: 12px;
    }
    .btn-sm { padding: 6px 12px; font-size: 12px; }
  `],
})
export class ArtistasListComponent implements OnInit {
  // Inyección de servicios
  private svc = inject(ArtistasService);
  // Se marca como 'protected' para que sea accesible desde el template HTML
  protected auth = inject(AuthService);

  // Signals para una reactividad fina y eficiente
  artistas = signal<Artista[]>([]);
  loading = signal(false);

  ngOnInit() {
    this.load(); // Carga inicial de datos al montar el componente
  }

  /**
   * Obtiene la lista de artistas desde el servicio
   */
  load() {
    this.loading.set(true);
    this.svc.list().subscribe({
      next: (r) => {
        this.artistas.set(r);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        // Aquí se podría añadir una notificación de error al usuario
      },
    });
  }

  /**
   * Gestiona el borrado de un artista tras confirmación
   * @param a Objeto del artista a eliminar
   */
  del(a: Artista) {
    // Confirmación nativa del navegador
    if (!confirm(`¿Eliminar "${a.nombre}"?`)) return;

    this.svc.delete(a.id).subscribe({
      next: () => {
        // Tras eliminar, refrescamos la lista automáticamente
        this.load();
      },
      error: () => {
        alert('Error al eliminar el artista. Es posible que tenga registros relacionados.');
      },
    });
  }
}