import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar">
      <div class="brand" [routerLink]="['/']">
        <span class="logo">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="10" stroke="url(#gradient)" stroke-width="2"/>
            <circle cx="12" cy="12" r="3" fill="url(#gradient)"/>
            <path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="url(#gradient)" stroke-width="2" stroke-linecap="round"/>
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#c084fc"/>
                <stop offset="100%" stop-color="#a855f7"/>
              </linearGradient>
            </defs>
          </svg>
        </span>
        <span class="brand-text">Lyriq</span>
      </div>

      <div class="links">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}">Inicio</a>
        <a routerLink="/canciones" routerLinkActive="active">Canciones</a>
        <a routerLink="/artistas" routerLinkActive="active">Artistas</a>
        <a routerLink="/generos" routerLinkActive="active">Generos</a>
        <a routerLink="/spotify" routerLinkActive="active" class="spotify-link">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="2" fill="none"/>
            <path d="M21 21l-4.35-4.35" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          Spotify
        </a>
        @if (auth.isAuthenticated()) {
          <a routerLink="/mis-listas" routerLinkActive="active">Mis listas</a>
        }
      </div>

      <div class="user">
        @if (auth.isAuthenticated()) {
          <a routerLink="/perfil" class="profile-link" title="Ver perfil">
            <span class="avatar-small">{{ inicial() }}</span>
            <span class="hello">
              {{ auth.user()?.name }}
              @if (auth.isAdmin()) {
                <span class="admin-badge">ADMIN</span>
              }
            </span>
          </a>
          <button class="btn btn-ghost" (click)="logout()">Salir</button>
        } @else {
          <a routerLink="/login" class="btn btn-ghost">Iniciar sesion</a>
          <a routerLink="/register" class="btn">Registrarse</a>
        }
      </div>
    </nav>
  `,
  styles: [`
    .navbar {
      height: 72px;
      background: linear-gradient(180deg, rgba(10, 10, 15, 0.98) 0%, rgba(10, 10, 15, 0.95) 100%);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      padding: 0 32px;
      gap: 40px;
      position: sticky;
      top: 0;
      z-index: 100;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      transition: transform 0.2s ease;
    }
    .brand:hover {
      transform: scale(1.02);
    }
    .logo {
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .brand-text {
      font-weight: 700;
      font-size: 22px;
      background: linear-gradient(135deg, #c084fc 0%, #a855f7 100%);
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .links {
      display: flex;
      gap: 8px;
      flex: 1;
    }
    .links a {
      color: var(--text-dim);
      font-size: 14px;
      font-weight: 500;
      padding: 8px 16px;
      border-radius: var(--radius-full);
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .links a:hover {
      color: var(--text);
      background: var(--bg-elev-2);
    }
    .links a.active {
      color: var(--accent-light);
      background: var(--accent-subtle);
    }
    .spotify-link svg {
      opacity: 0.7;
    }
    .user {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .hello {
      font-size: 14px;
      color: var(--text-dim);
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .admin-badge {
      background: linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%);
      color: #fff;
      font-size: 10px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: var(--radius-full);
      letter-spacing: 0.05em;
    }
    .profile-link {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 6px 14px 6px 6px;
      border-radius: var(--radius-full);
      transition: all 0.2s ease;
      color: inherit;
      border: 1px solid transparent;
    }
    .profile-link:hover {
      background: var(--bg-elev-2);
      border-color: var(--border-accent);
      color: inherit;
    }
    .avatar-small {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--accent-light) 0%, var(--accent-dark) 100%);
      color: #fff;
      font-weight: 700;
      font-size: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 12px var(--accent-glow);
    }

    @media (max-width: 900px) {
      .navbar {
        padding: 0 20px;
        gap: 20px;
      }
      .links {
        gap: 4px;
      }
      .links a {
        padding: 8px 12px;
        font-size: 13px;
      }
    }

    @media (max-width: 768px) {
      .links a span:not(.spotify-link svg) {
        display: none;
      }
      .hello {
        display: none;
      }
    }
  `],
})
export class NavbarComponent {
  protected auth = inject(AuthService);
  private router = inject(Router);

  inicial(): string {
    return this.auth.user()?.name?.charAt(0).toUpperCase() || '?';
  }

  logout() {
    this.auth.logout().subscribe({
      next: () => this.router.navigate(['/login']),
      error: () => {
        // por si el token ya estaba caducado
        this.auth.forceLogout();
        this.router.navigate(['/login']);
      },
    });
  }
}
