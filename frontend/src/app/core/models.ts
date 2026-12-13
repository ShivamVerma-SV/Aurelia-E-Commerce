export type Role = 'CUSTOMER' | 'ADMIN';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Session {
  token: string;
  user: User;
}

export interface Category {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  stock: number;
  active: boolean;
  version: number;
  category: Category;
}

export interface ProductInput extends Omit<Product, 'id' | 'category'> {
  categoryId: number;
}

export interface Listing<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface Totals {
  subtotal: number;
  gstRate: number;
  gst: number;
  total: number;
}

export interface CartItem {
  productId: number;
  name: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  amount: number;
  stock: number;
  available: boolean;
}

export interface Cart {
  items: CartItem[];
  totals: Totals;
}

export interface Address {
  recipient: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface OrderSummary {
  id: number;
  customerId: number;
  customerName: string;
  status: OrderStatus;
  createdAt: string;
  totals: Totals;
}

export interface OrderDetails {
  order: OrderSummary;
  address: Address;
  paymentMethod: 'COD';
  items: { productId: number; name: string; unitPrice: number; quantity: number }[];
}

export interface Dashboard {
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  totalProducts: number;
  pendingOrders: number;
  lowStockProducts: number;
}
