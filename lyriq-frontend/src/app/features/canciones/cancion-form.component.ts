import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CancionesService } from '../../core/services/canciones.service';
import { ArtistasService } from '../../core/services/artistas.service';
import { GenerosService } from '../../core/services/generos.service';
import { Artista, Genero } from '../../core/models/models';

@Component({
  selector: 'app-cancion-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page" style="max-width:600px">
      <h1>{{ isEdit() ? 'Editar canción' : 'Nueva canción' }}</h1>

      @if (errorMsg(); as msg) {
        <div class="alert">{{ msg }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="form-group">
          <label>Título *</label>
          <input formControlName="titulo" />
        </div>

        <div class="form-group">
          <label>Álbum</label>
          <input formControlName="album" />
        </div>

        <div class="form-group">
          <label>Artista *</label>
          <select formControlName="artista_id">
            <option [ngValue]="null">— Selecciona —</option>
            @for (a of artistas(); track a.id) {
              <option [ngValue]="a.id">{{ a.nombre }}</option>
            }
          </select>
        </div>

        <div class="form-group">
          <label>Género *</label>
          <select formControlName="genero_id">
            <option [ngValue]="null">— Selecciona —</option>
            @for (g of generos(); track g.id) {
              <option [ngValue]="g.id">{{ g.nombre }}</option>
            }
          </select>
        </div>

        <div class="form-group">
          <label>Año lanzamiento</label>
          <input type="number" formControlName="anio_lanzamiento" min="1900" [max]="anioActual" />
        </div>

        <div class="form-group">
          <label>Duración (formato HH:MM:SS) *</label>
          <input formControlName="duracion" placeholder="00:03:45" />
        </div>

        <div class="actions">
          <button type="submit" class="btn" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Guardando…' : (isEdit() ? 'Actualizar' : 'Crear') }}
          </button>
          <a class="btn btn-ghost" routerLink="/canciones">Cancelar</a>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .actions { display: flex; gap: 12px; margin-top: 8px; }
    select option { background: var(--bg-elev-2); color: var(--text); }
  `],
})
export class CancionFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private cancionesSvc = inject(CancionesService);
  private artistasSvc = inject(ArtistasService);
  private generosSvc = inject(GenerosService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  isEdit = signal(false);
  loading = signal(false);
  errorMsg = signal<string | null>(null);
  artistas = signal<Artista[]>([]);
  generos = signal<Genero[]>([]);
  anioActual = new Date().getFullYear();
  private id: number | null = null;

  form = this.fb.group({
    titulo: ['', [Validators.required]],
    album: [''],
    artista_id: [null as number | null, [Validators.required]],
    genero_id: [null as number | null, [Validators.required]],
    anio_lanzamiento: [null as number | null],
    duracion: ['', [Validators.required]],
  });

  ngOnInit() {
    this.artistasSvc.list().subscribe(r => this.artistas.set(r));
    this.generosSvc.list().subscribe(r => this.generos.set(r));

    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.isEdit.set(true);
      this.cancionesSvc.get(this.id).subscribe(c => {
        this.form.patchValue({
          titulo: c.titulo,
          album: c.album || '',
          artista_id: c.artista_id,
          genero_id: c.genero_id,
          anio_lanzamiento: c.anio_lanzamiento ?? null,
          duracion: c.duracion,
        });
      });
    }
  }

  submit() {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMsg.set(null);

    const data = this.form.getRawValue();
    const obs = this.isEdit()
      ? this.cancionesSvc.update(this.id!, data as any)
      : this.cancionesSvc.create(data as any);

    obs.subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/canciones']);
      },
      error: (err) => {
        this.loading.set(false);
        const errors = err?.error?.errors;
        this.errorMsg.set(
          errors ? Object.values(errors).flat().join(' ') : (err?.error?.message || 'Error al guardar')
        );
      },
    });
  }
}
