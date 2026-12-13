import { Routes } from '@angular/router';

import { adminGuard, customerGuard } from './core/security';

export const routes: Routes = [
  { path: '', title: 'Aurelia | Carry well', loadComponent: () => import('./features/home/home').then(m => m.Home) },
  { path: 'shop', title: 'Shop | Aurelia', loadComponent: () => import('./features/products/products').then(m => m.ProductsPage) },
  { path: 'products/:id', title: 'Product | Aurelia', loadComponent: () => import('./features/products/product-detail').then(m => m.ProductDetail) },
  { path: 'login', title: 'Sign in | Aurelia', loadComponent: () => import('./features/auth/auth').then(m => m.AuthPage) },
  { path: 'register', title: 'Create an account | Aurelia', data: { register: true }, loadComponent: () => import('./features/auth/auth').then(m => m.AuthPage) },
  { path: 'cart', title: 'Your bag | Aurelia', canActivate: [customerGuard], loadComponent: () => import('./features/cart/cart').then(m => m.CartPage) },
  { path: 'checkout', title: 'Checkout | Aurelia', canActivate: [customerGuard], loadComponent: () => import('./features/cart/checkout').then(m => m.CheckoutPage) },
  { path: 'orders', title: 'Your orders | Aurelia', canActivate: [customerGuard], loadComponent: () => import('./features/orders/orders').then(m => m.OrdersPage) },
  { path: 'orders/:id/confirmation', title: 'Order placed | Aurelia', canActivate: [customerGuard], data: { confirmation: true }, loadComponent: () => import('./features/orders/order-detail').then(m => m.OrderDetailPage) },
  { path: 'orders/:id', title: 'Order details | Aurelia', canActivate: [customerGuard], loadComponent: () => import('./features/orders/order-detail').then(m => m.OrderDetailPage) },
  { path: 'admin', canActivate: [adminGuard], canActivateChild: [adminGuard], loadChildren: () => import('./features/admin/admin.routes').then(m => m.adminRoutes) },
  { path: '**', redirectTo: '' },
];
