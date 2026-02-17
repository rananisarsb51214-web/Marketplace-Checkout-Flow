import React, { useState, useMemo, useCallback } from 'react';
import { Product, OrderData, OrderProcessingResult } from '../types';
import { marketplaceService } from '../services/marketplaceService';
import LoadingSpinner from '../components/LoadingSpinner';

interface CheckoutFormProps {
  product: Product;
  quantity: number;
  setQuantity: (quantity: number) => void;
  onOrderProcessed: (result: OrderProcessingResult) => void;
}

export const CheckoutForm: React.FC<CheckoutFormProps> = ({
  product,
  quantity,
  setQuantity,
  onOrderProcessed,
}) => {
  const [shippingAddress, setShippingAddress] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const platformFeeRate = 0.03; // 3%
  const transactionFeeFixed = 0.30; // $0.30

  const calculateTotal = useCallback((qty: number, price: number) => {
    const subtotal = price * qty;
    const currentPlatformFee = subtotal * platformFeeRate;
    const currentTotal = subtotal + currentPlatformFee + transactionFeeFixed;
    return {
      subtotal,
      platformFee: currentPlatformFee,
      transactionFee: transactionFeeFixed,
      total: currentTotal,
    };
  }, []);

  const { subtotal, platformFee, transactionFee, total } = useMemo(
    () => calculateTotal(quantity, product.price),
    [quantity, product.price, calculateTotal]
  );

  const handleQuantityChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuantity = parseInt(e.target.value, 10);
    if (!isNaN(newQuantity) && newQuantity >= 1 && newQuantity <= product.stockQuantity) {
      setQuantity(newQuantity);
    } else if (newQuantity < 1) {
      setQuantity(1);
    } else if (newQuantity > product.stockQuantity) {
      setQuantity(product.stockQuantity);
    }
  }, [product.stockQuantity, setQuantity]);

  const handlePlaceOrder = useCallback(async () => {
    setError(null);
    if (!shippingAddress.trim()) {
      setError('Shipping address is required.');
      return;
    }

    setLoading(true);
    try {
      const orderData: OrderData = {
        productId: product.id,
        quantity: quantity,
        shippingAddress: shippingAddress,
      };
      const result = await marketplaceService.processOrder(orderData);
      onOrderProcessed(result);
    } catch (err: any) {
      setError(err.message || 'Failed to process order. Please try again.');
      console.error('Error processing order:', err);
    } finally {
      setLoading(false);
    }
  }, [product.id, quantity, shippingAddress, onOrderProcessed]);

  return (
    <div className="p-4 space-y-6">
      <h2 className="text-2xl font-semibold text-gray-800 text-center mb-4">Checkout Summary</h2>

      {/* Product Info */}
      <div className="flex items-center space-x-4 border-b pb-4">
        <img src={product.imageUrl} alt={product.name} className="w-20 h-20 object-cover rounded-md" />
        <div>
          <p className="font-medium text-gray-900">{product.name}</p>
          <p className="text-gray-600">${product.price.toFixed(2)} each</p>
        </div>
      </div>

      {/* Quantity Selector */}
      <div className="flex items-center justify-between">
        <label htmlFor="quantity" className="block text-sm font-medium text-gray-700">
          Quantity:
        </label>
        <input
          type="number"
          id="quantity"
          value={quantity}
          onChange={handleQuantityChange}
          min="1"
          max={product.stockQuantity}
          className="mt-1 block w-24 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm text-center p-2"
          disabled={loading}
        />
      </div>

      {/* Order Totals */}
      <div className="space-y-2 border-t pt-4">
        <div className="flex justify-between text-gray-700">
          <span>Subtotal:</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-700">
          <span>Platform Fee (3%):</span>
          <span>${platformFee.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-700">
          <span>Transaction Fee:</span>
          <span>${transactionFee.toFixed(2)}</span>
        </div>
        <div className="flex justify-between font-bold text-lg text-gray-900 border-t pt-2">
          <span>Total:</span>
          <span>${total.toFixed(2)}</span>
        </div>
      </div>

      {/* Shipping Address Input */}
      <div>
        <label htmlFor="shippingAddress" className="block text-sm font-medium text-gray-700 mb-1">
          Shipping Address:
        </label>
        <textarea
          id="shippingAddress"
          rows={3}
          value={shippingAddress}
          onChange={(e) => setShippingAddress(e.target.value)}
          placeholder="Enter your full shipping address"
          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2"
          disabled={loading}
        ></textarea>
      </div>

      {error && <p className="text-red-500 text-sm text-center">{error}</p>}

      {loading ? (
        <LoadingSpinner />
      ) : (
        <button
          onClick={handlePlaceOrder}
          disabled={loading || !shippingAddress.trim()}
          className={`w-full py-3 px-4 rounded-md text-white font-semibold transition duration-300 ease-in-out
            ${loading || !shippingAddress.trim()
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50'
            }`}
        >
          Place Order & Pay
        </button>
      )}
    </div>
  );
};