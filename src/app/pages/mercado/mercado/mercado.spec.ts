import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Mercado } from './mercado';

describe('Mercado', () => {
  let component: Mercado;
  let fixture: ComponentFixture<Mercado>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Mercado],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Mercado);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
