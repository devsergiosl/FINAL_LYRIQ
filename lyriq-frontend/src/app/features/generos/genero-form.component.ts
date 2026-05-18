import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { GenerosService } from '../../core/services/generos.service';

@Component({
  selector: 'app-genero-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page" style="max-width:600px">
      <h1>{{ isEdit() ? 'Editar género' : 'Nuevo género' }}</h1>

      @if (errorMsg(); as msg) {
        <div class="alert">{{ msg }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="form-group">
          <label>Nombre *</label>
          <input formControlName="nombre" />
        </div>

        <div class="form-group">
          <label>Descripción</label>
          <textarea formControlName="descripcion" rows="3"></textarea>
        </div>

        <div class="form-group">
          <label>Subgénero</label>
          <input formControlName="subgenero" />
        </div>

        <div class="form-group">
          <label>Origen</label>
          <input formControlName="origen" />
        </div>

        <div class="form-group">
          <label>Popularidad (0-100)</label>
          <input type="number" formControlName="popularidad" min="0" max="100" />
        </div>

        <div class="actions">
          <button type="submit" class="btn" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Guardando…' : (isEdit() ? 'Actualizar' : 'Crear') }}
          </button>
          <a class="btn btn-ghost" routerLink="/generos">Cancelar</a>
        </div>
      </form>
    </div>
  `,
  styles: [`.actions { display: flex; gap: 12px; margin-top: 8px; }`],
})
export class GeneroFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private svc = inject(GenerosService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  isEdit = signal(false);
  loading = signal(false);
  errorMsg = signal<string | null>(null);
  private id: number | null = null;

  form = this.fb.group({
    nombre: ['', [Validators.required]],
    descripcion: [''],
    subgenero: [''],
    origen: [''],
    popularidad: [null as number | null],
  });

  ngOnInit() {
    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.isEdit.set(true);
      this.svc.get(this.id).subscribe(g => {
        this.form.patchValue({
          nombre: g.nombre,
          descripcion: g.descripcion || '',
          subgenero: g.subgenero || '',
          origen: g.origen || '',
          popularidad: g.popularidad ?? null,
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
      ? this.svc.update(this.id!, data as any)
      : this.svc.create(data as any);

    obs.subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/generos']);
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
