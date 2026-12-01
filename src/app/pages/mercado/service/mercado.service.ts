import { Injectable, Signal, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams, httpResource } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { NuevoProducto, PaginaProductos, Producto, ProductoCreado } from '../producto';
import { API_URL } from '../mercado/origen-api';

export const RUTA_PRODUCTO = '/products';

@Injectable({ providedIn: 'root'})
export class MercadoService {
    private readonly http = inject(HttpClient);
    private readonly origen = API_URL;
    private url(): string {
        return this.origen + RUTA_PRODUCTO; 
    }

    listado(
        pagina: Signal<number>, tamano: number, 
        categoria: Signal<string>, termino: Signal<string>, ordenadoPor: Signal<string>
    ){
        return httpResource<PaginaProductos>(() => {
            const q = termino().trim();
            const sortBy = ordenadoPor();
            let params = new HttpParams();
            
            if(q){
                params = params .set('q',q) .set('limit', tamano) .set('skip', (pagina() -1 ) * tamano)
                return {
                    url: `${this.url()}/search`,
                    params
                };
            }
            
            if (sortBy) {
                 params = params .set('sortBy',sortBy) .set('order', 'desc') .set('limit', 3)
                return {
                    url: `${this.url()}/category/${categoria()}`,
                    params
                };
            }
            
            params = params .set('limit',tamano) .set('skip', (pagina() -1 ) * tamano);
            return {
                url: `${this.url()}/category/${categoria()}`,
                params
            };
        });
    }

    porId(id: number): Observable<Producto>{
        return this.http.get<Producto>(`${this.url()}/${id}`).pipe(
            catchError((err: HttpErrorResponse) => throwError(() => new Error(mensajeDe(err)))),
        )
    }

    registrar(producto: NuevoProducto): Observable<ProductoCreado>{
        return this.http.post<ProductoCreado>(`${this.url()}/add`, producto);
    }

    cambio(id: number, datos: {stock: number}):Observable<Producto>{
        return this.http.patch<Producto>(`${this.url()}/${id}`, datos);
    }

    eliminar(id: number): Observable<Producto & {isDeleted: boolean}>{
        return this.http.delete<Producto & {isDeleted: boolean}>(`${this.url()}/${id}`)
    }

    
}

export function mensajeDe(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) return 'Ocurrió un error inesperado.';
  if (err.status === 0) return 'No hay conexión con el servidor. Verifique la red o la dirección de la API.';
  if (err.status === 404) return `No existe el registro solicitado (${err.error?.message ?? '404'}).`;
  if (err.status >= 500) return 'El servidor falló. Intente de nuevo en unos minutos.';
  return `La petición fue rechazada (${err.status}).`;
}
