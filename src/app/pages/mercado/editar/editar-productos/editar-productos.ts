import { Peticion } from './../../lista/lista-productos/lista-productos';
import { Component, inject, signal, computed, effect } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { MercadoService, mensajeDe } from '../../service/mercado.service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { API_URL } from '../../mercado/origen-api';
import { NuevoProducto, Producto, ProductoCreado } from '../../producto';

@Component({
  imports: [CurrencyPipe, ReactiveFormsModule],
  standalone: true,
  selector: 'app-editar-productos',
  styleUrl: './editar-productos.css',
  templateUrl: './editar-productos.html',
})
export class EditarProductos {
  private readonly mercadoService = inject(MercadoService);
  private readonly fb = inject(FormBuilder);
  readonly tamano = 5;
  readonly pagina = signal(1);
  readonly cat = signal('groceries');
  readonly tBusqueda = signal('');
  readonly ordenarPor = signal('');
  protected readonly editando = signal(false);
  readonly idEditando = signal<number | null>(null);
  readonly eliminados = signal<number[]>([]);
  readonly stockM = signal<Record<number, number>>({});
  readonly agregados = signal<(ProductoCreado & { _key: number })[]>([]);
  private secuencia = 0;
  private readonly claveEditando = signal<number | null>(null);

  readonly bitacora = signal<Peticion[]>([]);

  readonly recurso = this.mercadoService.listado(
    this.pagina, 
    this.tamano, 
    this.cat, 
    this.tBusqueda,
    this.ordenarPor
  );

  readonly paginas = computed (() => (this.recurso.hasValue() ? Math.ceil(this.recurso.value().total / this.tamano) : 1));
  readonly mensaje = computed(() => mensajeDe(this.recurso.error()));

  readonly productos = computed(() => {
    const lista = this.recurso.value()?.products ?? [];
    const idsELiminados = this.eliminados();
    const stock = this.stockM();
    const nuevos = this.agregados();

    const productsActualiados = lista.filter(p => !idsELiminados.includes(p.id))
    .map(p => ({
      ...p,
      stock: stock[p.id] ?? p.stock
    }));

    return [...nuevos, ...productsActualiados]
  });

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

protected readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0.01)]],
    stock:[0, [Validators.required, Validators.min(0)]],
    category: ['groceries', Validators.required],
  });



  guardar() {
    if(this.form.invalid){
      this.form.markAllAsTouched();
      return;
    }
    const datos = this.form.getRawValue();

    if (this.editando()) {
      const id = this.idEditando();
      if(id == null) return;

      const clave = this.claveEditando();
      if (clave != null) {
        
        this.agregados.update(lista =>
          lista.map(a => (a._key === clave ? { ...a, stock: datos.stock } : a))
        );
        this.anotar('PATCH',`/products/${id}`,'local · producto creado actualizado',true);
        this.cancelar();
        return;
      }

      this.mercadoService.cambio(id, {stock: datos.stock}).subscribe({
        next: () => {
          this.stockM.update(stock => ({...stock, [id]: datos.stock}));
          this.anotar('PATCH',`/products/${id}`,'200 · registro con el cambio',true);

          this.cancelar();
        },
        error: (e) => {
          this.anotar('PATCH',`/products/${id}`,`${e.status} · ${mensajeDe(e)}`,false);
        }
      });
    } else {
      const nuevoProducto: NuevoProducto = datos;

      this.mercadoService.registrar(nuevoProducto).subscribe({
        next: (respuesta) => {
         
          const clave = ++this.secuencia;
          this.agregados.update(lista => [{ ...respuesta, _key: clave }, ...lista]);
          this.anotar('POST','/products/add','201 · producto registrado',true);

          this.cancelar();
        },
        error: (e) => {
          this.anotar('POST','/products/add', `${e.status} · ${mensajeDe(e)}`,false);
        }
      });
    }
  }

  cambiar(p: Producto | (ProductoCreado & { _key: number })) {
    this.idEditando.set(p.id);
    this.claveEditando.set('_key' in p ? p._key : null);
    this.form.patchValue({
      title: p.title,
      price: p.price,
      stock: p.stock,
      category: p.category
    }); 
    this.form.controls.title.disable();
    this.form.controls.category.disable();
    this.form.controls.price.disable();
    this.editando.set(true);
  }

  cancelar() {
    this.form.reset({
      title:'',
      price: 0,
      stock: 0,
      category: 'groceries'
    });

    this.form.enable();
    this.idEditando.set(null);
    this.claveEditando.set(null);
    this.editando.set(false);
  }

  eliminar(p: Producto | (ProductoCreado & { _key: number })): void {
    if('_key' in p){
      
      this.agregados.update(lista => lista.filter(a => a._key !== p._key));
      this.anotar('DELETE',`/products/${p.id}`,'local · producto creado eliminado',true);
      return;
    }

    this.mercadoService.eliminar(p.id).subscribe({
      next: (r) => {
        if(r.isDeleted){
          this.eliminados.update(ids => [... ids, p.id]);
        }
        this.anotar('DELETE',`/products/${p.id}`,`200 · isDeleted ${r.isDeleted}`,true);
      },
      error: (e) => {
        this.anotar('DELETE', `/products/${p.id}`, `${e.status} · ${mensajeDe(e)}`, false);
      }
    });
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
