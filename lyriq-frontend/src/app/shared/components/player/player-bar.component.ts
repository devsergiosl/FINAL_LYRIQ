import { Component, computed, inject } from '@angular/core';
import { PlayerService } from '../../../core/services/player.service';

@Component({
  selector: 'app-player-bar',
  standalone: true,
  template: `
    @if (player.current(); as song) {
      <div class="player">
        <div class="info">
          <div class="song-art">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5" opacity="0.5"/>
              <circle cx="12" cy="12" r="4" fill="currentColor"/>
            </svg>
          </div>
          <div class="song-details">
            <div class="title">{{ song.titulo }}</div>
            <div class="artist">{{ song.artista?.nombre || '—' }}</div>
          </div>
          @if (player.mode() === 'simulated') {
            <div class="mode-tag" title="No hay preview disponible — simulando reproduccion">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              Demo
            </div>
          } @else if (player.mode() === 'real') {
            <div class="mode-tag real-tag" title="Reproduciendo preview de 30s de Spotify">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9 18V5l12-2v13"/>
                <circle cx="6" cy="18" r="3"/>
                <circle cx="18" cy="16" r="3"/>
              </svg>
              Preview
            </div>
          }
        </div>

        <div class="center">
          <div class="controls">
            <button class="ctrl" (click)="player.prev()" title="Anterior">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="19 20 9 12 19 4"/>
                <line x1="5" y1="19" x2="5" y2="5" stroke="currentColor" stroke-width="2"/>
              </svg>
            </button>
            <button class="ctrl play" (click)="player.toggle()" [title]="player.isPlaying() ? 'Pausar' : 'Reproducir'">
              @if (player.loadingPreview()) {
                <span class="spinner"></span>
              } @else if (player.isPlaying()) {
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16"/>
                  <rect x="14" y="4" width="4" height="16"/>
                </svg>
              } @else {
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21"/>
                </svg>
              }
            </button>
            <button class="ctrl" (click)="player.next()" title="Siguiente">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 4 15 12 5 20"/>
                <line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" stroke-width="2"/>
              </svg>
            </button>
          </div>
          <div class="progress-row">
            <span class="time">{{ formatTime(player.progressSec()) }}</span>
            <div class="progress-container">
              <input
                type="range"
                class="progress"
                min="0"
                [max]="player.durationSec()"
                [value]="player.progressSec()"
                (input)="onSeek($event)"
              />
              <div class="progress-fill" [style.width.%]="progressPercent()"></div>
            </div>
            <span class="time">{{ formatTime(player.durationSec()) }}</span>
          </div>
        </div>

        <div class="queue-info">
          @if (player.queue().length > 1) {
            <div class="queue-badge">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="8" y1="6" x2="21" y2="6"/>
                <line x1="8" y1="12" x2="21" y2="12"/>
                <line x1="8" y1="18" x2="21" y2="18"/>
                <line x1="3" y1="6" x2="3.01" y2="6"/>
                <line x1="3" y1="12" x2="3.01" y2="12"/>
                <line x1="3" y1="18" x2="3.01" y2="18"/>
              </svg>
              {{ player.currentIndex() + 1 }} / {{ player.queue().length }}
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .player {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      height: 90px;
      background: linear-gradient(180deg, rgba(18, 18, 26, 0.98) 0%, rgba(10, 10, 15, 0.99) 100%);
      backdrop-filter: blur(16px);
      border-top: 1px solid var(--border);
      display: grid;
      grid-template-columns: 1fr 2fr 1fr;
      align-items: center;
      padding: 0 32px;
      z-index: 100;
      box-shadow: 0 -4px 30px rgba(0, 0, 0, 0.4);
    }
    .info {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .song-art {
      width: 50px;
      height: 50px;
      border-radius: var(--radius-md);
      background: linear-gradient(135deg, var(--accent-dark) 0%, var(--accent) 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: rgba(255, 255, 255, 0.9);
      box-shadow: 0 0 20px var(--accent-glow);
    }
    .song-details {
      min-width: 0;
    }
    .info .title {
      font-weight: 600;
      font-size: 14px;
      margin-bottom: 3px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .info .artist {
      color: var(--text-dim);
      font-size: 12px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .mode-tag {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 10px;
      color: var(--text-dim);
      padding: 4px 8px;
      background: var(--bg-elev-3);
      border-radius: var(--radius-full);
      letter-spacing: 0.03em;
      margin-left: 8px;
    }
    .real-tag {
      color: var(--accent-light);
      background: var(--accent-subtle);
    }
    .center {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .controls {
      display: flex;
      gap: 20px;
      align-items: center;
    }
    .ctrl {
      background: transparent;
      color: var(--text-dim);
      padding: 8px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
    }
    .ctrl:hover { 
      color: var(--text);
      background: var(--bg-elev-2);
    }
    .ctrl.play {
      background: linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%);
      color: #fff;
      width: 48px;
      height: 48px;
      box-shadow: 0 0 20px var(--accent-glow);
    }
    .ctrl.play:hover { 
      transform: scale(1.08);
      box-shadow: 0 0 30px var(--accent-glow);
    }
    .progress-row {
      display: flex;
      gap: 12px;
      width: 100%;
      max-width: 500px;
      align-items: center;
    }
    .time {
      font-size: 11px;
      color: var(--text-dim);
      min-width: 40px;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
    .progress-container {
      flex: 1;
      position: relative;
      height: 4px;
      background: var(--bg-elev-3);
      border-radius: 2px;
    }
    .progress {
      position: absolute;
      top: 50%;
      left: 0;
      transform: translateY(-50%);
      width: 100%;
      height: 16px;
      opacity: 0;
      cursor: pointer;
      z-index: 2;
      background: transparent;
      border: none;
      padding: 0;
    }
    .progress-fill {
      position: absolute;
      top: 0;
      left: 0;
      height: 100%;
      background: linear-gradient(90deg, var(--accent) 0%, var(--accent-light) 100%);
      border-radius: 2px;
      pointer-events: none;
      transition: width 0.1s linear;
    }
    .progress-container:hover .progress-fill {
      box-shadow: 0 0 8px var(--accent-glow);
    }
    .queue-info {
      display: flex;
      justify-content: flex-end;
    }
    .queue-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--text-dim);
      font-size: 12px;
      padding: 6px 12px;
      background: var(--bg-elev-2);
      border-radius: var(--radius-full);
      border: 1px solid var(--border);
    }
    .spinner {
      width: 18px;
      height: 18px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media (max-width: 768px) {
      .player {
        grid-template-columns: 1fr 1fr;
        height: 80px;
        padding: 0 16px;
      }
      .queue-info {
        display: none;
      }
      .mode-tag {
        display: none;
      }
    }
  `],
})
export class PlayerBarComponent {
  protected player = inject(PlayerService);

  progressPercent() {
    const duration = this.player.durationSec();
    if (!duration) return 0;
    return (this.player.progressSec() / duration) * 100;
  }

  onSeek(ev: Event) {
    const value = Number((ev.target as HTMLInputElement).value);
    this.player.seek(value);
  }

  formatTime(sec: number): string {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
}
