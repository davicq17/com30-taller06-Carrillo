import { Component, inject, computed, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MercadoService, mensajeDe } from '../../service/mercado.service';

@Component({
  imports: [RouterLink, CurrencyPipe],
  selector: 'app-lista-productos',
  styleUrl: './lista-productos.css',
  templateUrl: './lista-productos.html',
})
export class ListaProductos {
  private readonly mercadoService = inject(MercadoService);
  readonly tamano = 5;
  readonly pagina = signal(1);
  readonly cat = signal('groceries');

  readonly recurso = this.mercadoService.listado(this.pagina, this.tamano, this.cat);

  readonly paginas = computed (() => (this.recurso.hasValue() ? Math.ceil(this.recurso.value().total / this.tamano) : 1));
  readonly groceries = computed(() => (this.recurso.hasValue() ? this.recurso.value().products.filter((t) => t.category === 'groceries').length : 0));
  readonly mensaje = computed(() => mensajeDe(this.recurso.error()));
}
