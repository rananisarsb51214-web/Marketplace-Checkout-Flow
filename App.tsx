import React, { useState } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { ProductDetail } from './pages/ProductDetail';
import { CheckoutForm } from './pages/CheckoutForm';
import { OrderConfirmation } from './pages/OrderConfirmation';
import { OrderProcessingResult, Product } from './types';

function App() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [orderResult, setOrderResult] = useState<OrderProcessingResult | null>(null);
  const navigate = useNavigate();

  const handleSelectProduct = (product: Product, quantityToSet: number) => {
    setSelectedProduct(product);
    setQuantity(quantityToSet); // Use the quantity passed from ProductDetail
    navigate('/checkout');
  };

  const handleSetOrderResult = (result: OrderProcessingResult) => {
    setOrderResult(result);
    navigate('/confirmation');
  };

  return (
    <div className="container mx-auto p-4 max-w-lg bg-white shadow-lg rounded-lg">
      <h1 className="text-3xl font-bold text-center text-gray-800 mb-6">Marketplace Checkout</h1>
      <Routes>
        <Route path="/" element={<ProductDetail onSelectProduct={handleSelectProduct} />} />
        <Route
          path="/checkout"
          element={
            selectedProduct ? (
              <CheckoutForm
                product={selectedProduct}
                quantity={quantity}
                setQuantity={setQuantity}
                onOrderProcessed={handleSetOrderResult}
              />
            ) : (
              <p className="text-center text-gray-600">No product selected. Please go back to select a product.</p>
            )
          }
        />
        <Route
          path="/confirmation"
          element={
            orderResult ? (
              <OrderConfirmation orderResult={orderResult} />
            ) : (
              <p className="text-center text-gray-600">No order details found. Please complete the checkout process.</p>
            )
          }
        />
      </Routes>
    </div>
  );
}

export default App;