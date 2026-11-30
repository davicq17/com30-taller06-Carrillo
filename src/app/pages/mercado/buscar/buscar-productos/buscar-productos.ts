import { Component, effect, inject, input, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { Producto } from '../../producto';
import { MercadoService } from '../../service/mercado.service';

@Component({
  imports: [ReactiveFormsModule, CurrencyPipe, DecimalPipe],
  standalone: true,
  selector: 'app-buscar-productos',
  styleUrl: './buscar-productos.css',
  templateUrl: './buscar-productos.html',
})
export class BuscarProductos {

  private readonly mercadoService = inject(MercadoService);
  private readonly router = inject(Router);

  readonly id = input<string>();

  readonly codigo = new FormControl<number | null>(
    null,
    [Validators.required, Validators.min(1)]
  );

  readonly form = new FormGroup({
    codigo: this.codigo
  });

  readonly producto = signal<Producto | null>(null);
  readonly error = signal('');
  readonly buscando = signal(false);

  /** Token para descartar respuestas viejas si el usuario busca varias veces. */
  private peticion = 0;

  constructor() {
    effect(() => {
      const id = Number(this.id());

      if (!id || !Number.isInteger(id) || id < 1) {
        this.peticion++;
        this.producto.set(null);
        this.error.set('');
        this.buscando.set(false);
        return;
      }

      this.codigo.setValue(id, { emitEvent: false });
      this.buscando.set(true);
      this.error.set('');
      this.producto.set(null);

      const token = ++this.peticion;

      this.mercadoService.porId(id).subscribe({

        next: (p) => {
          if (token !== this.peticion) return;
          this.producto.set(p);
          this.buscando.set(false);
        },

        error: (e: Error) => {
          if (token !== this.peticion) return;
          this.producto.set(null);
          this.error.set(e.message);
          this.buscando.set(false);
        }

      });
    });
  }

  ir(): void {
    if (this.codigo.invalid || !this.codigo.value) {
      this.codigo.markAsTouched();
      return;
    }

    this.router.navigate(['/mercado/buscar'], {
      queryParams: {
        id: this.codigo.value
      }
    });
  }

  /** Primera imagen disponible, con respaldo en el thumbnail. */
  imagen(p: Producto): string {
    return p.images?.[0] ?? p.thumbnail ?? '';
  }

  precioFinal(p: Producto): number {
    const precio = p.price ?? 0;
    const descuento = p.discountPercentage ?? 0;
    return precio - (precio * descuento / 100);
  }

  /** Clase del badge de disponibilidad según el estado que entregue la API. */
  claseDisponibilidad(p: Producto): string {
    switch (p.availabilityStatus) {
      case 'In Stock':
        return 'stock-badge stock-available';
      case 'Low Stock':
        return 'stock-badge stock-low';
      default:
        return 'stock-badge stock-unavailable';
    }
  }

  /** Texto legible para valores numéricos que pueden venir vacíos. */
  conUnidad(valor: number | null | undefined, unidad: string): string {
    return valor == null ? 'No especificado' : `${valor} ${unidad}`;
  }
}
