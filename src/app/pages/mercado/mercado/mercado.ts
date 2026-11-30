import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { API_URL } from './origen-api';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-mercado',
  styleUrl: './mercado.css',
  templateUrl: './mercado.html',
})
export class Mercado {
  protected readonly o = API_URL;
}
