import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ListasService } from '../../core/services/listas.service';
import { ListaReproduccion } from '../../core/models/models';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (auth.user(); as u) {
      <div class="page">
        <!-- Cabecera -->
        <section class="perfil-header">
          <div class="avatar">
            {{ inicial(u.name) }}
          </div>
          <div class="perfil-info">
            <span class="perfil-label">Perfil</span>
            <h1>{{ u.name }}</h1>
            <div class="perfil-meta">
              <span>{{ u.email }}</span>
              @if (auth.isAdmin()) {
                <span class="badge admin">ADMIN</span>
              } @else {
                <span class="badge">{{ u.rol || 'user' }}</span>
              }
            </div>
          </div>
        </section>

        <!-- Stats rápidas -->
        <section class="stats">
          <div class="stat-card">
            <div class="stat-value">{{ misListas().length }}</div>
            <div class="stat-label">Listas</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ totalCanciones() }}</div>
            <div class="stat-label">Canciones en tus listas</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ publicasCount() }}</div>
            <div class="stat-label">Listas públicas</div>
          </div>
        </section>

        <!-- Datos de la cuenta -->
        <section class="section">
          <h2>Datos de la cuenta</h2>
          <div class="data-grid">
            <div class="data-row">
              <span class="data-label">Nombre</span>
              <span class="data-value">{{ u.name }}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Email</span>
              <span class="data-value">{{ u.email }}</span>
            </div>
            <div class="data-row">
              <span class="data-label">Rol</span>
              <span class="data-value">{{ u.rol || 'user' }}</span>
            </div>
            <div class="data-row">
              <span class="data-label">ID</span>
              <span class="data-value">#{{ u.id }}</span>
            </div>
            @if (u.plan_id) {
              <div class="data-row">
                <span class="data-label">Plan</span>
                <span class="data-value">#{{ u.plan_id }}</span>
              </div>
            }
          </div>
        </section>

        <!-- Mis listas -->
        <section class="section">
          <div class="section-header">
            <h2>Mis listas</h2>
            <a routerLink="/mis-listas/nueva" class="btn">+ Nueva lista</a>
          </div>
          @if (loadingListas()) {
            <p class="muted">Cargando…</p>
          } @else if (misListas().length === 0) {
            <p class="muted">Aún no tienes listas. <a routerLink="/mis-listas/nueva">Crea la primera</a>.</p>
          } @else {
            <div class="lista-grid">
              @for (l of misListas(); track l.id) {
                <a class="lista-card" [routerLink]="['/mis-listas', l.id]">
                  <div class="lista-cover">🎵</div>
                  <div class="lista-info">
                    <div class="lista-name">{{ l.nombre_lista }}</div>
                    <div class="lista-meta">
                      {{ l.canciones?.length || 0 }} canciones · {{ l.privacidad }}
                    </div>
                  </div>
                </a>
              }
            </div>
          }
        </section>

        <!-- Acciones admin -->
        @if (auth.isAdmin()) {
          <section class="section">
            <h2>Panel de administrador</h2>
            <div class="admin-grid">
              <a routerLink="/canciones/nueva" class="admin-card">
                <span class="admin-icon">🎶</span>
                <span class="admin-title">Crear canción</span>
              </a>
              <a routerLink="/artistas/nuevo" class="admin-card">
                <span class="admin-icon">🎤</span>
                <span class="admin-title">Crear artista</span>
              </a>
              <a routerLink="/generos/nuevo" class="admin-card">
                <span class="admin-icon">🎼</span>
                <span class="admin-title">Crear género</span>
              </a>
            </div>
          </section>
        }

        <!-- Cerrar sesión -->
        <section class="section">
          <button class="btn btn-danger" (click)="logout()">Cerrar sesión</button>
        </section>
      </div>
    }
  `,
  styles: [`
    .muted { color: var(--text-dim); }

    /* Header */
    .perfil-header {
      display: flex;
      gap: 24px;
      align-items: flex-end;
      padding: 32px 0;
      border-bottom: 1px solid var(--border);
      margin-bottom: 32px;
    }
    .avatar {
      width: 160px;
      height: 160px;
      border-radius: 50%;
      background: linear-gradient(135deg, #c084fc, #a855f7);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 64px;
      font-weight: 700;
      color: #000;
      flex-shrink: 0;
    }
    .perfil-info { flex: 1; }
    .perfil-label {
      text-transform: uppercase;
      font-size: 12px;
      color: var(--text-dim);
    }
    .perfil-info h1 {
      font-size: 48px;
      margin: 8px 0 12px;
    }
    .perfil-meta {
      display: flex;
      gap: 12px;
      align-items: center;
      color: var(--text-dim);
      font-size: 14px;
    }
    .badge {
      background: rgba(255, 255, 255, 0.1);
      color: var(--text-dim);
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 4px;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .badge.admin {
      background: var(--accent);
      color: #000;
    }

    /* Stats */
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 16px;
      margin-bottom: 48px;
    }
    .stat-card {
      background: var(--bg-elev);
      border-radius: 8px;
      padding: 20px;
      text-align: center;
    }
    .stat-value {
      font-size: 36px;
      font-weight: 700;
      color: var(--accent);
    }
    .stat-label {
      color: var(--text-dim);
      font-size: 13px;
      margin-top: 4px;
    }

    /* Sections */
    .section {
      margin-bottom: 48px;
    }
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .section-header h2 { margin: 0; }

    /* Datos */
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
    .data-label {
      color: var(--text-dim);
      font-size: 13px;
    }
    .data-value {
      font-weight: 500;
    }

    /* Listas */
    .lista-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 12px;
    }
    .lista-card {
      background: var(--bg-elev);
      border-radius: 8px;
      padding: 12px;
      display: flex;
      gap: 12px;
      transition: background .15s;
      color: inherit;
    }
    .lista-card:hover {
      background: var(--bg-elev-2);
      color: inherit;
    }
    .lista-cover {
      width: 56px;
      height: 56px;
      border-radius: 4px;
      background: linear-gradient(135deg, #c084fc, #a855f7);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      flex-shrink: 0;
    }
    .lista-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .lista-name {
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .lista-meta {
      color: var(--text-dim);
      font-size: 12px;
    }

    /* Admin */
    .admin-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 12px;
    }
    .admin-card {
      background: var(--bg-elev);
      border-radius: 8px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: center;
      text-align: center;
      transition: background .15s, transform .15s;
      color: inherit;
    }
    .admin-card:hover {
      background: var(--bg-elev-2);
      color: inherit;
      transform: translateY(-2px);
    }
    .admin-icon { font-size: 32px; }
    .admin-title { font-weight: 600; font-size: 14px; }
  `],
})
export class PerfilComponent implements OnInit {
  protected auth = inject(AuthService);
  private listasSvc = inject(ListasService);
  private router = inject(Router);

  misListas = signal<ListaReproduccion[]>([]);
  loadingListas = signal(false);

  ngOnInit() {
    this.loadingListas.set(true);
    this.listasSvc.misListas().subscribe({
      next: (r) => {
        this.misListas.set(r);
        this.loadingListas.set(false);
      },
      error: () => this.loadingListas.set(false),
    });
  }

  inicial(name: string): string {
    return name?.charAt(0).toUpperCase() || '?';
  }

  totalCanciones(): number {
    return this.misListas().reduce((acc, l) => acc + (l.canciones?.length || 0), 0);
  }

  publicasCount(): number {
    return this.misListas().filter(l => l.privacidad === 'público').length;
  }

  logout() {
    this.auth.logout().subscribe({
      next: () => this.router.navigate(['/login']),
      error: () => {
        this.auth.forceLogout();
        this.router.navigate(['/login']);
      },
    });
  }
}
