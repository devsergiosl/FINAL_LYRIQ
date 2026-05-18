import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ListasService } from '../../core/services/listas.service';

@Component({
  selector: 'app-lista-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page" style="max-width:500px">
      <h1>{{ isEdit() ? 'Editar lista' : 'Nueva lista' }}</h1>

      @if (errorMsg(); as msg) {
        <div class="alert">{{ msg }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="form-group">
          <label>Nombre *</label>
          <input formControlName="nombre_lista" />
        </div>

        <div class="form-group">
          <label>Privacidad *</label>
          <select formControlName="privacidad">
            <option value="público">Pública</option>
            <option value="privado">Privada</option>
          </select>
        </div>

        <div class="actions">
          <button type="submit" class="btn" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Guardando…' : (isEdit() ? 'Actualizar' : 'Crear') }}
          </button>
          <a class="btn btn-ghost" routerLink="/mis-listas">Cancelar</a>
        </div>
      </form>
    </div>
  `,
  styles: [`.actions { display: flex; gap: 12px; margin-top: 8px; }`],
})
export class ListaFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private svc = inject(ListasService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  isEdit = signal(false);
  loading = signal(false);
  errorMsg = signal<string | null>(null);
  private id: number | null = null;

  form = this.fb.nonNullable.group({
    nombre_lista: ['', [Validators.required]],
    privacidad: ['público' as 'público' | 'privado', [Validators.required]],
  });

  ngOnInit() {
    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.isEdit.set(true);
      this.svc.get(this.id).subscribe(l => {
        this.form.patchValue({
          nombre_lista: l.nombre_lista,
          privacidad: l.privacidad,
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
      ? this.svc.update(this.id!, data)
      : this.svc.create(data);

    obs.subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/mis-listas']);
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
