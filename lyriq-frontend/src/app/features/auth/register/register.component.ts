import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-glow"></div>
      <form class="auth-card" [formGroup]="form" (ngSubmit)="submit()">
        <div class="auth-header">
          <div class="auth-logo">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="url(#regGradient)" stroke-width="2"/>
              <circle cx="12" cy="12" r="3" fill="url(#regGradient)"/>
              <path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="url(#regGradient)" stroke-width="2" stroke-linecap="round"/>
              <defs>
                <linearGradient id="regGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#c084fc"/>
                  <stop offset="100%" stop-color="#a855f7"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <h1>Crear cuenta</h1>
          <p class="auth-subtitle">Unete a Lyriq y descubre tu musica</p>
        </div>

        @if (errorMsg(); as msg) {
          <div class="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {{ msg }}
          </div>
        }

        <div class="form-group">
          <label>Nombre</label>
          <div class="input-wrapper">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="input-icon">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            <input formControlName="name" autocomplete="name" placeholder="Tu nombre" />
          </div>
        </div>

        <div class="form-group">
          <label>Email</label>
          <div class="input-wrapper">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="input-icon">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
            <input type="email" formControlName="email" autocomplete="email" placeholder="tu@email.com" />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Contrasena</label>
            <div class="input-wrapper">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="input-icon">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0110 0v4"/>
              </svg>
              <input type="password" formControlName="password" autocomplete="new-password" placeholder="Min. 6 caracteres" />
            </div>
          </div>

          <div class="form-group">
            <label>Confirmar</label>
            <div class="input-wrapper">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="input-icon">
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <input type="password" formControlName="password_confirmation" autocomplete="new-password" placeholder="Repite la contrasena" />
            </div>
          </div>
        </div>

        <button type="submit" class="btn btn-full" [disabled]="form.invalid || loading()">
          @if (loading()) {
            <span class="spinner"></span>
            Creando cuenta...
          } @else {
            Crear cuenta
          }
        </button>

        <div class="divider">
          <span>o</span>
        </div>

        <p class="alt">
          Ya tienes cuenta? <a routerLink="/login">Inicia sesion</a>
        </p>
      </form>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      min-height: calc(100vh - 72px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 40px 24px;
      position: relative;
    }
    .auth-glow {
      position: absolute;
      top: 30%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 500px;
      height: 500px;
      background: radial-gradient(ellipse, var(--accent-glow) 0%, transparent 70%);
      pointer-events: none;
      opacity: 0.4;
    }
    .auth-card {
      background: var(--bg-elev);
      padding: 40px;
      border-radius: var(--radius-lg);
      width: 100%;
      max-width: 480px;
      position: relative;
      border: 1px solid var(--border);
      box-shadow: var(--shadow-md);
    }
    .auth-header {
      text-align: center;
      margin-bottom: 32px;
    }
    .auth-logo {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 64px;
      height: 64px;
      background: var(--bg-elev-2);
      border-radius: var(--radius-lg);
      margin-bottom: 20px;
      box-shadow: 0 0 30px var(--accent-glow);
    }
    .auth-card h1 { 
      margin-bottom: 8px; 
      font-size: 28px;
      background: linear-gradient(135deg, var(--text) 0%, var(--text-dim) 100%);
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .auth-subtitle {
      color: var(--text-dim);
      font-size: 14px;
      margin: 0;
    }
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
    .input-wrapper {
      position: relative;
    }
    .input-icon {
      position: absolute;
      left: 14px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-dim);
      pointer-events: none;
    }
    .input-wrapper input {
      padding-left: 44px;
    }
    .btn-full { 
      width: 100%; 
      margin-top: 8px;
      padding: 14px 24px;
    }
    .alert {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .divider {
      display: flex;
      align-items: center;
      margin: 24px 0;
    }
    .divider::before,
    .divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--border);
    }
    .divider span {
      padding: 0 16px;
      color: var(--text-dim);
      font-size: 13px;
    }
    .alt { 
      text-align: center; 
      margin: 0;
      color: var(--text-dim); 
      font-size: 14px; 
    }
    .alt a { 
      color: var(--accent-light);
      font-weight: 500;
    }
    .alt a:hover {
      text-decoration: underline;
    }
    .spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media (max-width: 500px) {
      .form-row {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  loading = signal(false);
  errorMsg = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    password_confirmation: ['', [Validators.required]],
  });

  submit() {
    if (this.form.invalid) return;
    const { name, email, password, password_confirmation } = this.form.getRawValue();
    if (password !== password_confirmation) {
      this.errorMsg.set('Las contrasenas no coinciden');
      return;
    }
    this.loading.set(true);
    this.errorMsg.set(null);

    this.auth.register(name, email, password, password_confirmation).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/canciones']);
      },
      error: (err) => {
        this.loading.set(false);
        const errors = err?.error?.errors;
        if (errors) {
          this.errorMsg.set(Object.values(errors).flat().join(' '));
        } else {
          this.errorMsg.set(err?.error?.message || 'Error al registrar');
        }
      },
    });
  }
}
