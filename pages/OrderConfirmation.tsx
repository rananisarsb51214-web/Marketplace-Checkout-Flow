import React from 'react';
import { OrderProcessingResult } from '../types';
import { useNavigate } from 'react-router-dom';

interface OrderConfirmationProps {
  orderResult: OrderProcessingResult;
}

export const OrderConfirmation: React.FC<OrderConfirmationProps> = ({ orderResult }) => {
  const navigate = useNavigate();

  return (
    <div className="p-6 text-center space-y-6">
      <svg
        className="mx-auto h-16 w-16 text-green-500"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        ></path>
      </svg>
      <h2 className="text-3xl font-bold text-gray-800">Order Placed Successfully!</h2>
      <p className="text-gray-600 text-lg">Thank you for your purchase.</p>

      <div className="bg-gray-50 p-4 rounded-lg text-left space-y-2">
        <p className="text-gray-700">
          <span className="font-semibold">Order ID:</span> {orderResult.orderId}
        </p>
        <p className="text-gray-700">
          <span className="font-semibold">Product:</span> {orderResult.productName}
        </p>
        <p className="text-gray-700">
          <span className="font-semibold">Quantity:</span> {orderResult.quantity}
        </p>
        <p className="text-gray-700">
          <span className="font-semibold">Shipping Address:</span> {orderResult.shippingAddress}
        </p>
        <div className="border-t pt-2 mt-2">
          <p className="text-gray-700">
            <span className="font-semibold">Total Amount Paid:</span>{' '}
            <span className="text-green-600 font-bold">${orderResult.total.toFixed(2)}</span>
          </p>
          <p className="text-gray-500 text-sm">
            (Includes platform fee: ${orderResult.platformFee.toFixed(2)} and transaction fee: ${orderResult.transactionFee.toFixed(2)})
          </p>
        </div>
        {orderResult.requiresAction && (
          <p className="text-orange-500 font-semibold mt-4">
            Payment requires additional action. Please check your email for instructions.
          </p>
        )}
      </div>

      <button
        onClick={() => navigate('/')}
        className="mt-8 py-3 px-6 rounded-md bg-blue-600 text-white font-semibold hover:bg-blue-700 transition duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
      >
        Continue Shopping
      </button>
    </div>
  );
};