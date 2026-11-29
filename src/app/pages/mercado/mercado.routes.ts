import { Routes } from "@angular/router"
import { Mercado } from "./mercado/mercado"

export const mercadoRoutes: Routes = [
    {path: '', component: Mercado,
        children: [
            {path: '', redirectTo: 'lista', pathMatch: 'full'},
            {path: 'lista', title:'T09 · Lista', loadComponent: () => import('./lista/lista-productos/lista-productos').then((m) => m.ListaProductos)},
            {path: 'editar', title: 'T09 · Editar', loadComponent: () => import('./editar/editar-productos/editar-productos').then((m) => m.EditarProductos)},
            {path: 'buscar', title: 'T09 · Buscar', loadComponent: ()=> import('./buscar/buscar-productos/buscar-productos').then((m) => m.BuscarProductos)}
        ],
    }
]