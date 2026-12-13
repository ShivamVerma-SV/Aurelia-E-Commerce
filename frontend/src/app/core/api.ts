import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import {
  Address, Cart, Category, Dashboard, Listing, OrderDetails, OrderStatus, OrderSummary,
  Product, ProductInput, Session,
} from './models';
import { SessionStore } from './session';

export const API_BASE = '/api/v1';

export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const fields = error.error?.fields as { field: string; message: string }[] | undefined;
    if (fields?.length) return fields.map(({ field, message }) => `${field} ${message}`).join('. ');
    if (typeof error.error?.detail === 'string') return error.error.detail;
    if (error.status === 401) return 'Please sign in again.';
    if (error.status === 403) return 'This account cannot access this page.';
    if (error.status === 0) return 'The server is unavailable. Check your connection and retry.';
  }
  return 'Something went wrong. Please try again.';
}

@Injectable({ providedIn: 'root' })
export class Api {
  readonly #http = inject(HttpClient);
  readonly #session = inject(SessionStore);
  readonly cartCount = signal(0);

  signIn(form: { email: string; password: string }) {
    return this.#http.post<Session>(`${API_BASE}/auth/login`, form);
  }

  register(form: { name: string; email: string; password: string }) {
    return this.#http.post<Session>(`${API_BASE}/auth/register`, form);
  }

  signOut() {
    return this.#http.post<void>(`${API_BASE}/auth/logout`, {});
  }

  acceptSession(session: Session | null): void {
    this.cartCount.set(0);
    this.#session.set(session);
  }

  categories() {
    return this.#http.get<Category[]>(`${API_BASE}/categories`);
  }

  products(params: { q?: string; category?: number; sort?: string; page?: number; size?: number } = {}, admin = false) {
    return this.#http.get<Listing<Product>>(`${API_BASE}${admin ? '/admin' : ''}/products`, { params });
  }

  product(id: number, admin = false) {
    return this.#http.get<Product>(`${API_BASE}${admin ? '/admin' : ''}/products/${id}`);
  }

  loadCart() {
    return this.#http.get<Cart>(`${API_BASE}/cart`).pipe(tap(cart => this.updateCount(cart)));
  }

  addItem(productId: number, quantity = 1) {
    return this.#http.post<Cart>(`${API_BASE}/cart/items`, { productId, quantity })
      .pipe(tap(cart => this.updateCount(cart)));
  }

  updateItem(productId: number, quantity: number) {
    return this.#http.put<Cart>(`${API_BASE}/cart/items/${productId}`, { quantity })
      .pipe(tap(cart => this.updateCount(cart)));
  }

  removeItem(productId: number) {
    return this.#http.delete<Cart>(`${API_BASE}/cart/items/${productId}`).pipe(tap(cart => this.updateCount(cart)));
  }

  clearCart() {
    return this.#http.delete<Cart>(`${API_BASE}/cart`).pipe(tap(cart => this.updateCount(cart)));
  }

  checkout(address: Address, requestKey: string) {
    return this.#http.post<OrderDetails>(`${API_BASE}/orders/checkout`, { address, requestKey })
      .pipe(tap(() => this.cartCount.set(0)));
  }

  orders(page = 0, status: OrderStatus | '' = '', admin = false) {
    const params: Record<string, string | number> = { page };
    if (status) params['status'] = status;
    return this.#http.get<Listing<OrderSummary>>(`${API_BASE}${admin ? '/admin' : ''}/orders`, { params });
  }

  order(id: number, admin = false) {
    return this.#http.get<OrderDetails>(`${API_BASE}${admin ? '/admin' : ''}/orders/${id}`);
  }

  cancelOrder(id: number) {
    return this.#http.post<OrderDetails>(`${API_BASE}/orders/${id}/cancel`, {});
  }

  dashboard() {
    return this.#http.get<Dashboard>(`${API_BASE}/admin/dashboard`);
  }

  saveProduct(form: ProductInput, id?: number) {
    const path = `${API_BASE}/admin/products`;
    return id ? this.#http.put<Product>(`${path}/${id}`, form) : this.#http.post<Product>(path, form);
  }

  deactivateProduct(id: number) {
    return this.#http.delete<void>(`${API_BASE}/admin/products/${id}`);
  }

  saveCategory(name: string, id?: number) {
    const path = `${API_BASE}/admin/categories`;
    return id ? this.#http.put<Category>(`${path}/${id}`, { name }) : this.#http.post<Category>(path, { name });
  }

  deleteCategory(id: number) {
    return this.#http.delete<void>(`${API_BASE}/admin/categories/${id}`);
  }

  updateOrder(id: number, status: OrderStatus) {
    return this.#http.put<OrderDetails>(`${API_BASE}/admin/orders/${id}/status`, { status });
  }

  private updateCount(cart: Cart): void {
    this.cartCount.set(cart.items.reduce((sum, item) => sum + item.quantity, 0));
  }
}
