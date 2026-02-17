export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  lowStockThreshold: number;
  sellerId: string;
  imageUrl: string;
}

export interface OrderData {
  productId: string;
  quantity: number;
  shippingAddress: string;
}

export interface OrderProcessingResult {
  orderId: string;
  clientSecret: string;
  total: number;
  platformFee: number;
  transactionFee: number;
  requiresAction: boolean;
  productName: string;
  quantity: number;
  shippingAddress: string;
}

export interface StockChangeEntry {
  timestamp: string; // ISO string
  oldStockQuantity: number;
  newStockQuantity: number;
  oldLowStockThreshold: number;
  newLowStockThreshold: number;
  changedBy: string; // User ID or name
}