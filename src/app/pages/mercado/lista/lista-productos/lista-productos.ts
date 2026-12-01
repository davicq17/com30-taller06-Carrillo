import { Component, inject, computed, signal, effect } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MercadoService, mensajeDe } from '../../service/mercado.service';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, map, scan } from 'rxjs';
import { API_URL } from '../../mercado/origen-api';


export interface Peticion { verbo: string; url: string; resultado: string; ok: boolean; }
@Component({
  imports: [RouterLink, CurrencyPipe, ReactiveFormsModule],
  selector: 'app-lista-productos',
  styleUrl: './lista-productos.css',
  templateUrl: './lista-productos.html',
})
export class ListaProductos {
  private readonly mercadoService = inject(MercadoService);
  readonly tamano = 5;
  readonly pagina = signal(1);
  readonly cat = signal('groceries');
  readonly tBusqueda = signal('');
  readonly ordenarPor = signal('');

  readonly bitacora = signal<Peticion[]>([]);

  readonly recurso = this.mercadoService.listado(
    this.pagina, 
    this.tamano, 
    this.cat, 
    this.tBusqueda,
    this.ordenarPor
  );


constructor() {

  effect(() => {
    const estado = this.recurso.status();

    if (estado === 'resolved' && this.recurso.hasValue()) {

      const productos = this.recurso.value().products;

      this.anotar('GET',this.obtenerUrl(),`200 · ${productos.length} productos`,true);
    }

    if (estado === 'error') {
      this.anotar('GET',this.obtenerUrl(),mensajeDe(this.recurso.error()),false);
    }
  });

}

  readonly paginas = computed (() => (this.recurso.hasValue() ? Math.ceil(this.recurso.value().total / this.tamano) : 1));
  readonly n_repo = computed(() => (this.recurso.hasValue() ? this.recurso.value().products.filter((p) => p.stock < 10).length : 0));
  readonly reponer = computed(() => (this.recurso.hasValue() ? this.recurso.value().products.filter((p) => p.stock < 10): []));
  readonly mensaje = computed(() => mensajeDe(this.recurso.error()));

  // busqueda reactiva
  protected readonly buscar = new FormControl('', {nonNullable: true});
  protected readonly estadoBusqueda = toSignal(
    this.buscar.valueChanges.pipe(
      map((texto) => texto.trim()),

      debounceTime(300),
      distinctUntilChanged(),
    ),
    { initialValue: '' }
  );

  protected readonly recursoFiltrados = computed(() => {
    const texto = this.estadoBusqueda().toLowerCase();

    return this.recurso.value()?.products.filter((producto) => 
      producto.title.toLowerCase().includes(texto)
    );
  });

  // busqueda GET
  readonly title = new FormControl<string | null>(
    null,
    [Validators.required]
  );

  readonly form = new FormGroup({
    title: this.title
  });

  ir(): void {
    if (this.title.invalid || !this.title.value){
      this.title.markAllAsTouched();
      return;
    }

    this.pagina.set(1);
    this.ordenarPor.set('');
    this.tBusqueda.set(this.title.value.trim());
  }

  // ordenamiento
  ordenar(): void {
    this.pagina.set(1);
    this.tBusqueda.set('');
    this.title.reset();
    this.ordenarPor.set('price');
  }

  limpiarBusqueda(): void{
    this.title.reset();
    this.buscar.setValue('');
    this.pagina.set(1);
    this.tBusqueda.set('');
    this.ordenarPor.set('');
  }


private obtenerUrl(): string {
  const q = this.tBusqueda().trim();
  const sortBy = this.ordenarPor();
  const skip = (this.pagina() - 1) * this.tamano;

  if (q) {
    return `${API_URL}/products/search?q=${encodeURIComponent(q)}&limit=${this.tamano}&skip=${skip}`;
  }

  if (sortBy) {
    return `${API_URL}/products/category/${this.cat()}?sortBy=${sortBy}&order=desc&limit=3`;
  }

  return `${API_URL}/products/category/${this.cat()}?limit=${this.tamano}&skip=${skip}`;
}

private anotar(verbo: string, url: string, resultado: string, ok: boolean): void {
  this.bitacora.update((b) => [{ verbo, url, resultado, ok }, ...b].slice(0, 8));
}

}
