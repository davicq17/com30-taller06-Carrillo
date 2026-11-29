import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams, httpResource } from '@angular/common/http';
import { Observable, catchError, skip, throwError } from 'rxjs';
import { NuevoProducto, PaginaProductos, Producto } from '../producto';
import { API_URL } from '../mercado/origen-api';

export const RUTA_PRODUCTO = '/products'

@Injectable({ providedIn: 'root'})
export class MercadoService {
    private readonly http = inject(HttpClient);
    private readonly origen = API_URL;
    private url(): string {
        return this.origen + RUTA_PRODUCTO; 
    }

    pagina(limit: number, skip: number): Observable<PaginaProductos>{
        const params = new HttpParams().set('limit', limit).set('skip', skip);
        return this.http.get<PaginaProductos>(this.url(), {params});
    }

    listado(pagina: () => number, tamano: number){
        return httpResource<PaginaProductos>(() => ({
            url: this.url(),
            params: {limit: tamano, skip: (pagina() - 1) * tamano},
        }));
    }

    buscar(){}

    ordenar(){}

    porId(id: number): Observable<Producto>{
        return this.http.get<Producto>(`${this.url()}/${id}`).pipe(
            catchError((err: HttpErrorResponse) => throwError(() => new Error(mensajeDe(err)))),
        )
    }

    registrar(producto: NuevoProducto): Observable<Producto>{
        return this.http.post<Producto>(`${this.url()}/add`, producto);
    }

    editar(){}

    eliminar(id: number): Observable<Producto & {isDeleted: boolean}>{
        return this.http.delete<Producto & {isDeleted: boolean}>(`${this.url()}/${id}}`);
    }
}

export function mensajeDe(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) return 'Ocurrió un error inesperado.';
  if (err.status === 0) return 'No hay conexión con el servidor. Verifique la red o la dirección de la API.';
  if (err.status === 404) return `No existe el registro solicitado (${err.error?.message ?? '404'}).`;
  if (err.status >= 500) return 'El servidor falló. Intente de nuevo en unos minutos.';
  return `La petición fue rechazada (${err.status}).`;
}
