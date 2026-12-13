import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Api } from '../../core/api';
import { Cart } from '../../core/models';
import { CartPage } from './cart';

const bag: Cart = {
  items: [{ productId: 7, name: 'Demo Bottle', imageUrl: '/images/field-bottle.webp',
    unitPrice: 500, quantity: 1, amount: 500, stock: 8, available: true }],
  totals: { subtotal: 500, gstRate: 18, gst: 90, total: 590 },
};

describe('Shopping bag', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CartPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('shows loading and renders the backend subtotal, GST and payable amount', async () => {
    const fixture = TestBed.createComponent(CartPage);
    const view = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    expect(view.querySelector('.loading')?.textContent).toContain('Loading your bag');
    http.expectOne('/api/v1/cart').flush(bag);
    await fixture.whenStable();
    expect(view.querySelector('.totals')?.textContent).toContain('GST (18%)');
    expect(view.querySelector('.totals')?.textContent).toContain('₹90.00');
    expect(view.querySelector('.payable')?.textContent).toContain('₹590.00');
    expect(TestBed.inject(Api).cartCount()).toBe(1);

    const input = view.querySelector('input')!;
    input.value = '2';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    const request = http.expectOne('/api/v1/cart/items/7');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ quantity: 2 });
    request.flush({ items: [{ ...bag.items[0], quantity: 2, amount: 1000 }],
      totals: { subtotal: 1000, gstRate: 18, gst: 180, total: 1180 } });
    await fixture.whenStable();
    expect(view.querySelector('.payable')?.textContent).toContain('₹1,180.00');
    expect(TestBed.inject(Api).cartCount()).toBe(2);
  });

  it('renders API errors and can retry into an empty state', async () => {
    const fixture = TestBed.createComponent(CartPage);
    const view = fixture.nativeElement as HTMLElement;
    http.expectOne('/api/v1/cart').flush({ detail: 'Bag service unavailable.' }, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    expect(view.querySelector('[role=alert]')?.textContent).toContain('Bag service unavailable.');
    view.querySelector<HTMLButtonElement>('.alert button')?.click();
    http.expectOne('/api/v1/cart').flush({ items: [], totals: { subtotal: 0, gstRate: 18, gst: 0, total: 0 } });
    await fixture.whenStable();
    expect(view.textContent).toContain('Your bag is empty.');
  });
});
