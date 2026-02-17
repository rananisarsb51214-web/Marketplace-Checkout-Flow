import { OrderData, Product, OrderProcessingResult, StockChangeEntry } from '../types';

// Mock product data - made mutable for stock updates
let MOCK_PRODUCT: Product = {
  id: 'prod_xyz123',
  name: 'Mechanical Keyboard (Cherry MX Red)',
  description: 'A high-quality mechanical keyboard with durable Cherry MX Red switches for a smooth typing experience. Perfect for gaming and productivity.',
  price: 129.99,
  stockQuantity: 10,
  lowStockThreshold: 3,
  sellerId: 'seller_abc456',
  imageUrl: 'https://picsum.photos/400/300?random=1',
};

// Mock user ID
const MOCK_USER_ID = 'user_001';

// Global mock stock change history
let stockChangeHistory: StockChangeEntry[] = [];

export const marketplaceService = {
  /**
   * Simulates fetching a product by ID.
   * @param productId The ID of the product to fetch.
   * @returns A Promise resolving to the Product data or rejecting if not found.
   */
  fetchProduct: async (productId: string): Promise<Product> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (productId === MOCK_PRODUCT.id) {
          resolve({...MOCK_PRODUCT}); // Return a copy to prevent direct mutation outside the service
        } else {
          // Simulate not found by rejecting the promise
          reject(new Error('Product not found.'));
        }
      }, 500); // Simulate network delay
    });
  },

  /**
   * Simulates updating a product's stock quantity and low stock threshold.
   * @param productId The ID of the product to update.
   * @param newStockQuantity The new stock quantity.
   * @param newLowStockThreshold The new low stock threshold.
   * @returns A Promise resolving to the updated Product data.
   */
  updateProductStock: async (
    productId: string,
    newStockQuantity: number,
    newLowStockThreshold: number
  ): Promise<Product> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (productId !== MOCK_PRODUCT.id) {
          reject(new Error('Product not found for update.'));
          return;
        }
        if (newStockQuantity < 0 || newLowStockThreshold < 0) {
          reject(new Error('Stock quantity and low stock threshold cannot be negative.'));
          return;
        }
        if (newLowStockThreshold > newStockQuantity) {
          reject(new Error('Low stock threshold cannot be greater than stock quantity.'));
          return;
        }

        // Capture old values before updating
        const oldStockQuantity = MOCK_PRODUCT.stockQuantity;
        const oldLowStockThreshold = MOCK_PRODUCT.lowStockThreshold;

        MOCK_PRODUCT = {
          ...MOCK_PRODUCT,
          stockQuantity: newStockQuantity,
          lowStockThreshold: newLowStockThreshold,
        };

        // Record the stock change in history
        stockChangeHistory.push({
          timestamp: new Date().toISOString(),
          oldStockQuantity,
          newStockQuantity,
          oldLowStockThreshold,
          newLowStockThreshold,
          changedBy: 'Admin User', // Mock user for now
        });

        resolve({...MOCK_PRODUCT}); // Return a copy of the updated product
      }, 1000); // Simulate API call delay
    });
  },

  /**
   * Simulates fetching the stock change history for a product.
   * @param productId The ID of the product to fetch history for.
   * @returns A Promise resolving to an array of StockChangeEntry.
   */
  fetchStockHistory: async (productId: string): Promise<StockChangeEntry[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        // In a real app, this would filter history by productId.
        // For this mock, we assume all history is for the single MOCK_PRODUCT.
        // Return a reversed copy so the newest changes appear first.
        resolve([...stockChangeHistory].reverse());
      }, 300); // Simulate a small delay for fetching history
    });
  },

  /**
   * Simulates processing a marketplace order, similar to the provided backend function.
   * @param orderData The order details.
   * @returns A Promise resolving to the OrderProcessingResult.
   */
  processOrder: async (orderData: OrderData): Promise<OrderProcessingResult> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // 1. Validate product availability (mocked)
        if (orderData.quantity <= 0) {
          reject(new Error('Quantity must be positive'));
          return;
        }
        if (orderData.quantity > MOCK_PRODUCT.stockQuantity) {
          reject(new Error(`Product unavailable: Only ${MOCK_PRODUCT.stockQuantity} in stock.`));
          return;
        }

        // 2. Calculate total with fees (using mock product data)
        const productPrice = MOCK_PRODUCT.price;
        const platformFee = productPrice * orderData.quantity * 0.03; // 3% platform fee
        const transactionFee = 0.30; // Fixed $0.30
        const total = (productPrice * orderData.quantity) + platformFee + transactionFee;

        // 3. Create secure payment intent (mocked)
        const mockPaymentIntentId = `pi_${Math.random().toString(36).substring(2, 15)}`;
        const mockClientSecret = `cs_${Math.random().toString(36).substring(2, 15)}_test`;
        const requiresAction = false; // For simplicity, assume no action required

        // 4. Create order record (mocked)
        const mockOrderId = `ord_${Math.random().toString(36).substring(2, 15)}`;

        // 5. Reserve product inventory (mocked - for simplicity, we don't update MOCK_PRODUCT here for order processing)

        resolve({
          orderId: mockOrderId,
          clientSecret: mockClientSecret,
          total: parseFloat(total.toFixed(2)),
          platformFee: parseFloat(platformFee.toFixed(2)),
          transactionFee: transactionFee,
          requiresAction: requiresAction,
          productName: MOCK_PRODUCT.name,
          quantity: orderData.quantity,
          shippingAddress: orderData.shippingAddress,
        });
      }, 1500); // Simulate API call delay
    });
  },
};