import { Routes } from '@angular/router';

export const adminRoutes: Routes = [
  { path: '', title: 'Store overview | Aurelia', loadComponent: () => import('./dashboard').then(m => m.AdminDashboard) },
  { path: 'products', title: 'Products | Aurelia Admin', loadComponent: () => import('./admin-products').then(m => m.AdminProductsPage) },
  { path: 'products/new', title: 'Add product | Aurelia', loadComponent: () => import('./product-editor').then(m => m.ProductEditor) },
  { path: 'products/:id', title: 'Edit product | Aurelia', loadComponent: () => import('./product-editor').then(m => m.ProductEditor) },
  { path: 'categories', title: 'Categories | Aurelia Admin', loadComponent: () => import('./admin-categories').then(m => m.AdminCategories) },
  { path: 'inventory', title: 'Inventory | Aurelia', data: { inventory: true }, loadComponent: () => import('./admin-products').then(m => m.AdminProductsPage) },
  { path: 'orders', title: 'Orders | Aurelia Admin', data: { admin: true }, loadComponent: () => import('../orders/orders').then(m => m.OrdersPage) },
  { path: 'orders/:id', title: 'Order | Aurelia Admin', data: { admin: true }, loadComponent: () => import('../orders/order-detail').then(m => m.OrderDetailPage) },
];
