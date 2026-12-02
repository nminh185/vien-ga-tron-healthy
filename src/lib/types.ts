export type ProductCategory = 'balls' | 'sous_vide' | 'combo';

export interface ProductVariant {
  id: string;
  label: string;
  weightGrams: number;
  price: number;
  compareAtPrice?: number;
}

export interface ProductMacros {
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Product {
  id: string;
  category: ProductCategory;
  name: string;
  tagline: string;
  description: string;
  flavorColor: string;
  badge: string | null;
  imageUrl: string;
  variants: ProductVariant[];
  macros: ProductMacros;
  ingredients: string;
  pairingTips: string;
  spiceLevel: number;
  isActive: boolean;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock';
  sortOrder: number;
}

export interface CartItem {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  price: number;
  weightGrams: number;
  quantity: number;
  imageUrl: string;
  category: ProductCategory;
}

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'preparing'
  | 'delivering'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'vietqr';
export type PaymentStatus = 'unpaid' | 'pending_transfer' | 'paid';

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  district: string;
  address: string;
  deliveryDate: string;
  deliverySlot: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  couponCode: string | null;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  totalWeightGrams: number;
  bonusGiftText: string | null;
  note: string;
  items: CartItem[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  announcement: string;
  hotline: string;
  facebookUrl: string;
  messengerUrl: string;
  freeShipThreshold: number;
  bankId: string;
  bankName: string;
  accountNo: string;
  accountName: string;
}

export interface CouponRecord {
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrder: number;
  isActive: boolean;
}
