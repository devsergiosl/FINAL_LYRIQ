import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ArtistasService } from '../../core/services/artistas.service';
import { GenerosService } from '../../core/services/generos.service';
import { Genero } from '../../core/models/models';

@Component({
  selector: 'app-artista-form',
  standalone: true, // Componente independiente (no requiere NgModule)
  imports: [ReactiveFormsModule, RouterLink], // Importación de módulos necesarios para el template
  template: `
    <div class="page" style="max-width:600px">
      <!-- Título dinámico según el modo (Editar o Crear) -->
      <h1>{{ isEdit() ? 'Editar artista' : 'Nuevo artista' }}</h1>

      <!-- Mensaje de error condicional utilizando el nuevo flujo de control @if -->
      @if (errorMsg(); as msg) {
        <div class="alert">{{ msg }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="form-group">
          <label>Nombre *</label>
          <input formControlName="nombre" />
        </div>

        <div class="form-group">
          <label>Nacionalidad</label>
          <input formControlName="nacionalidad" />
        </div>

        <div class="form-group">
          <label>Género *</label>
          <select formControlName="genero_id">
            <option [ngValue]="null">— Selecciona —</option>
            <!-- Bucle para cargar la lista de géneros desde el Signal -->
            @for (g of generos(); track g.id) {
              <option [ngValue]="g.id">{{ g.nombre }}</option>
            }
          </select>
        </div>

        <div class="form-group">
          <label>Discográfica</label>
          <input formControlName="discografica" />
        </div>

        <div class="form-group">
          <label>Número de álbumes</label>
          <input type="number" formControlName="numero_albumes" min="0" />
        </div>

        <div class="form-group">
          <label>Seguidores</label>
          <input type="number" formControlName="seguidores" min="0" />
        </div>

        <div class="form-group">
          <label>Años activo</label>
          <input type="number" formControlName="anos_activo" min="0" />
        </div>

        <div class="actions">
          <!-- El botón se deshabilita si el formulario es inválido o está en proceso de carga -->
          <button type="submit" class="btn" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Guardando…' : (isEdit() ? 'Actualizar' : 'Crear') }}
          </button>
          <a class="btn btn-ghost" routerLink="/artistas">Cancelar</a>
        </div>
      </form>
    </div>
  `,
  styles: [`.actions { display: flex; gap: 12px; margin-top: 8px; }`],
})
export class ArtistaFormComponent implements OnInit {
  // Inyección de dependencias moderna mediante la función inject()
  private fb = inject(FormBuilder);
  private svc = inject(ArtistasService);
  private generosSvc = inject(GenerosService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // Definición de estados reactivos mediante Signals
  isEdit = signal(false); // Indica si estamos editando un registro existente
  loading = signal(false); // Estado de carga para el feedback visual
  errorMsg = signal<string | null>(null); // Almacena mensajes de error del servidor
  generos = signal<Genero[]>([]); // Lista de géneros para el select
  private id: number | null = null; // ID del artista en caso de edición

  // Inicialización del formulario reactivo
  form = this.fb.group({
    nombre: ['', [Validators.required]],
    nacionalidad: [''],
    genero_id: [null as number | null, [Validators.required]],
    discografica: [''],
    numero_albumes: [null as number | null],
    seguidores: [null as number | null],
    anos_activo: [null as number | null],
  });

  ngOnInit() {
    // Carga inicial de la lista de géneros
    this.generosSvc.list().subscribe(g => this.generos.set(g));

    // Detección de parámetros en la URL para determinar si es edición
    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.isEdit.set(true);

      // Si hay ID, recuperamos los datos del artista para precargar el formulario
      this.svc.get(this.id).subscribe(a => {
        this.form.patchValue({
          nombre: a.nombre,
          nacionalidad: a.nacionalidad || '',
          genero_id: a.genero_id,
          discografica: a.discografica || '',
          numero_albumes: a.numero_albumes ?? null,
          seguidores: a.seguidores ?? null,
          anos_activo: a.anos_activo ?? null,
        });
      });
    }
  }

  /**
   * Envía el formulario al servidor
   */
  submit() {
    // Protección básica si el formulario no es válido
    if (this.form.invalid) return;

    this.loading.set(true);
    this.errorMsg.set(null);

    // Obtenemos todos los valores del formulario
    const data = this.form.getRawValue();

    // Determinamos qué método del servicio llamar (update o create)
    const obs = this.isEdit()
      ? this.svc.update(this.id!, data as any)
      : this.svc.create(data as any);

    // Ejecución de la petición
    obs.subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/artistas']); // Redirección tras éxito
      },
      error: (err) => {
        this.loading.set(false);
        // Manejo complejo de errores:
        // 1. Busca errores de validación específicos (Laravel style)
        // 2. Busca un mensaje general de error
        // 3. Fallback a un mensaje por defecto
        const errors = err?.error?.errors;
        this.errorMsg.set(
          errors ? Object.values(errors).flat().join(' ') : (err?.error?.message || 'Error al guardar')
        );
      },
    });
  }
}