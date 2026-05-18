import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ListasService } from '../../core/services/listas.service';
import { SpotifyService, SpotifyPlaylist } from '../../core/services/spotify.service';
import { AuthService } from '../../core/services/auth.service';
import { ListaReproduccion } from '../../core/models/models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  providers: [SpotifyService],
  template: `
    <div class="page">
      <!-- Hero -->
      <section class="hero">
        <div class="hero-glow"></div>
        <h1>
          @if (auth.isAuthenticated()) {
            Hola, {{ auth.user()?.name }}!
          } @else {
            Bienvenido a <span class="brand-highlight">Lyriq</span>
          }
        </h1>
        <p class="hero-sub">Descubre musica, crea tus listas y explora lo mas popular en Spotify.</p>
        @if (!auth.isAuthenticated()) {
          <div class="hero-actions">
            <a routerLink="/register" class="btn">Comenzar gratis</a>
            <a routerLink="/spotify" class="btn btn-ghost">Explorar musica</a>
          </div>
        }
      </section>

      <!-- Playlists destacadas de Spotify -->
      <section class="section">
        <div class="section-header">
          <h2>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="section-icon">
              <path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 002.5 2.5z"/>
            </svg>
            Destacadas en Spotify
          </h2>
          <a routerLink="/spotify" class="section-link">
            Ver mas
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </a>
        </div>
        @if (loadingSpotify()) {
          <div class="loading-state">
            <div class="spinner"></div>
            <span>Cargando playlists destacadas...</span>
          </div>
        } @else if (spotifyPlaylists().length === 0) {
          <p class="muted">No se pudieron cargar las playlists de Spotify.</p>
        } @else {
          <div class="playlist-grid">
            @for (p of spotifyPlaylists(); track p.nombre) {
              <a
                class="playlist-card"
                [href]="p.shareUrl"
                target="_blank"
                rel="noopener"
              >
                @if (p.cover) {
                  <img [src]="p.cover" [alt]="p.nombre" class="playlist-cover" />
                } @else {
                  <div class="playlist-cover-placeholder">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor" opacity="0.5">
                      <path d="M9 18V5l12-2v13"/>
                      <circle cx="6" cy="18" r="3"/>
                      <circle cx="18" cy="16" r="3"/>
                    </svg>
                  </div>
                }
                <div class="playlist-name">{{ p.nombre }}</div>
                @if (p.descripcion) {
                  <div class="playlist-desc" [innerHTML]="p.descripcion"></div>
                }
                <div class="badge spotify-badge">Spotify</div>
              </a>
            }
          </div>
        }
      </section>

      <!-- Listas publicas de Lyriq -->
      <section class="section">
        <div class="section-header">
          <h2>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="section-icon">
              <path d="M4 19.5A2.5 2.5 0 016.5 17H20"/>
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>
            </svg>
            Listas publicas de Lyriq
          </h2>
          @if (auth.isAuthenticated()) {
            <a routerLink="/mis-listas" class="section-link">
              Mis listas
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </a>
          }
        </div>
        @if (loadingLyriq()) {
          <div class="loading-state">
            <div class="spinner"></div>
            <span>Cargando listas...</span>
          </div>
        } @else if (lyriqPlaylists().length === 0) {
          <div class="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3">
              <path d="M9 18V5l12-2v13"/>
              <circle cx="6" cy="18" r="3"/>
              <circle cx="18" cy="16" r="3"/>
            </svg>
            <p>Aun no hay listas publicas. Crea la primera!</p>
          </div>
        } @else {
          <div class="playlist-grid">
            @for (l of lyriqPlaylists(); track l.id) {
              <a
                class="playlist-card"
                [routerLink]="['/listas', l.id]"
              >
                <div class="playlist-cover-placeholder lyriq-cover">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor" opacity="0.6">
                    <path d="M9 18V5l12-2v13"/>
                    <circle cx="6" cy="18" r="3"/>
                    <circle cx="18" cy="16" r="3"/>
                  </svg>
                </div>
                <div class="playlist-name">{{ l.nombre_lista }}</div>
                <div class="playlist-desc">
                  {{ l.canciones?.length || 0 }} canciones
                </div>
                <div class="badge lyriq-badge">Lyriq</div>
              </a>
            }
          </div>
        }
      </section>

      <!-- Acceso rapido -->
      <section class="section">
        <div class="section-header">
          <h2>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="section-icon">
              <circle cx="12" cy="12" r="10"/>
              <polygon points="10 8 16 12 10 16"/>
            </svg>
            Explora
          </h2>
        </div>
        <div class="quick-links">
          <a routerLink="/canciones" class="quick-card">
            <div class="quick-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M9 18V5l12-2v13"/>
                <circle cx="6" cy="18" r="3"/>
                <circle cx="18" cy="16" r="3"/>
              </svg>
            </div>
            <span class="quick-title">Canciones</span>
            <span class="quick-desc">Explora el catalogo completo</span>
          </a>
          <a routerLink="/artistas" class="quick-card">
            <div class="quick-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/>
                <path d="M19 10v2a7 7 0 01-14 0v-2"/>
                <line x1="12" y1="19" x2="12" y2="23"/>
                <line x1="8" y1="23" x2="16" y2="23"/>
              </svg>
            </div>
            <span class="quick-title">Artistas</span>
            <span class="quick-desc">Descubre artistas</span>
          </a>
          <a routerLink="/generos" class="quick-card">
            <div class="quick-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
                <line x1="8" y1="21" x2="16" y2="21"/>
                <line x1="12" y1="17" x2="12" y2="21"/>
              </svg>
            </div>
            <span class="quick-title">Generos</span>
            <span class="quick-desc">Navega por genero musical</span>
          </a>
          <a routerLink="/spotify" class="quick-card spotify-quick">
            <div class="quick-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <circle cx="11" cy="11" r="8"/>
                <path d="M21 21l-4.35-4.35"/>
              </svg>
            </div>
            <span class="quick-title">Buscar en Spotify</span>
            <span class="quick-desc">Encuentra cualquier cancion</span>
          </a>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .muted { color: var(--text-dim); }

    .hero {
      padding: 64px 0 48px;
      margin-bottom: 48px;
      position: relative;
      text-align: center;
    }
    .hero-glow {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 600px;
      height: 400px;
      background: radial-gradient(ellipse, var(--accent-glow) 0%, transparent 70%);
      pointer-events: none;
      opacity: 0.6;
    }
    .hero h1 {
      font-size: 56px;
      margin-bottom: 16px;
      position: relative;
      background: linear-gradient(135deg, var(--text) 0%, var(--text-dim) 100%);
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .brand-highlight {
      background: linear-gradient(135deg, var(--accent-light) 0%, var(--accent) 100%);
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .hero-sub {
      color: var(--text-dim);
      font-size: 18px;
      margin: 0 0 32px;
      position: relative;
    }
    .hero-actions {
      display: flex;
      gap: 16px;
      justify-content: center;
      position: relative;
    }

    .section {
      margin-bottom: 56px;
    }
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .section-header h2 {
      margin: 0;
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 22px;
    }
    .section-icon {
      color: var(--accent);
    }
    .section-link {
      color: var(--text-dim);
      font-size: 14px;
      font-weight: 500;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      border-radius: var(--radius-full);
      transition: all 0.2s ease;
    }
    .section-link:hover {
      color: var(--accent-light);
      background: var(--accent-subtle);
    }

    .loading-state {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--text-dim);
      padding: 24px;
    }

    .empty-state {
      text-align: center;
      padding: 48px 24px;
      background: var(--bg-elev);
      border-radius: var(--radius-lg);
      border: 1px dashed var(--border);
    }
    .empty-state p {
      color: var(--text-dim);
      margin: 16px 0 0;
    }

    .playlist-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 24px;
    }
    .playlist-card {
      background: var(--bg-elev);
      border-radius: var(--radius-lg);
      padding: 18px;
      transition: all 0.25s ease;
      display: block;
      color: inherit;
      position: relative;
      border: 1px solid var(--border);
    }
    .playlist-card:hover {
      background: var(--bg-elev-2);
      border-color: var(--border-accent);
      color: inherit;
      transform: translateY(-4px);
      box-shadow: var(--shadow-glow);
    }
    .playlist-cover, .playlist-cover-placeholder {
      width: 100%;
      aspect-ratio: 1;
      border-radius: var(--radius-md);
      object-fit: cover;
      margin-bottom: 14px;
    }
    .playlist-cover-placeholder {
      background: linear-gradient(135deg, #1ed760 0%, #1db954 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
    }
    .playlist-cover-placeholder.lyriq-cover {
      background: linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%);
    }
    .playlist-name {
      font-weight: 600;
      font-size: 15px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .playlist-desc {
      color: var(--text-dim);
      font-size: 13px;
      margin-top: 6px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .badge {
      position: absolute;
      top: 10px;
      right: 10px;
      font-size: 10px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: var(--radius-full);
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .spotify-badge {
      background: #1db954;
      color: #000;
    }
    .lyriq-badge {
      background: var(--accent-subtle);
      color: var(--accent-light);
      border: 1px solid var(--border-accent);
    }

    /* Quick links */
    .quick-links {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 20px;
    }
    .quick-card {
      background: var(--bg-elev);
      border-radius: var(--radius-lg);
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: all 0.25s ease;
      color: inherit;
      border: 1px solid var(--border);
    }
    .quick-card:hover {
      background: var(--bg-elev-2);
      border-color: var(--border-accent);
      color: inherit;
      transform: translateY(-4px);
      box-shadow: var(--shadow-glow);
    }
    .quick-card:hover .quick-icon {
      color: var(--accent-light);
      transform: scale(1.1);
    }
    .quick-icon {
      width: 56px;
      height: 56px;
      border-radius: var(--radius-md);
      background: var(--bg-elev-2);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--accent);
      transition: all 0.25s ease;
    }
    .quick-title {
      font-weight: 600;
      font-size: 16px;
    }
    .quick-desc {
      color: var(--text-dim);
      font-size: 13px;
    }
    .spotify-quick .quick-icon {
      background: rgba(30, 215, 96, 0.1);
      color: #1ed760;
    }
    .spotify-quick:hover .quick-icon {
      color: #1ed760;
    }

    @media (max-width: 768px) {
      .hero h1 {
        font-size: 36px;
      }
      .hero-sub {
        font-size: 16px;
      }
      .hero-actions {
        flex-direction: column;
        align-items: center;
      }
    }
  `],
})
export class HomeComponent implements OnInit {
  private spotify = inject(SpotifyService);
  private listas = inject(ListasService);
  protected auth = inject(AuthService);

  spotifyPlaylists = signal<SpotifyPlaylist[]>([]);
  lyriqPlaylists = signal<ListaReproduccion[]>([]);
  loadingSpotify = signal(false);
  loadingLyriq = signal(false);

  ngOnInit() {
    this.cargarSpotify();
    this.cargarLyriq();
  }

  private cargarSpotify() {
    this.loadingSpotify.set(true);
    this.spotify.destacadas().subscribe({
      next: (res) => {
        this.spotifyPlaylists.set(res);
        this.loadingSpotify.set(false);
      },
      error: () => this.loadingSpotify.set(false),
    });
  }

  private cargarLyriq() {
    this.loadingLyriq.set(true);
    this.listas.publicas().subscribe({
      next: (res) => {
        this.lyriqPlaylists.set(res);
        this.loadingLyriq.set(false);
      },
      error: () => this.loadingLyriq.set(false),
    });
  }
}
