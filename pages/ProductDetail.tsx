import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Product, StockChangeEntry } from '../types';
import { marketplaceService } from '../services/marketplaceService';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmationDialog from '../components/ConfirmationDialog';

interface ProductDetailProps {
  onSelectProduct: (product: Product, quantity: number) => void;
}

export const ProductDetail: React.FC<ProductDetailProps> = ({ onSelectProduct }) => {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeProductId, setActiveProductId] = useState<string>('prod_xyz123');

  // State for updating stock
  const [editableStockQuantity, setEditableStockQuantity] = useState<number>(0);
  const [editableLowStockThreshold, setEditableLowStockThreshold] = useState<number>(0);
  const [isUpdatingStock, setIsUpdatingStock] = useState<boolean>(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState<boolean>(false);
  
  // State for update status feedback
  const [updateStatusMessage, setUpdateStatusMessage] = useState<string | null>(null);
  const [isUpdateSuccess, setIsUpdateSuccess] = useState<boolean>(false);
  const messageTimeoutRef = useRef<number | null>(null);

  // State for stock change history
  const [stockHistory, setStockHistory] = useState<StockChangeEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // State for quantity to add to cart/checkout
  const [selectedQuantityForCheckout, setSelectedQuantityForCheckout] = useState<number>(1);
  const [quantityErrorMessage, setQuantityErrorMessage] = useState<string | null>(null);

  const clearStatusMessage = useCallback(() => {
    if (messageTimeoutRef.current) {
      clearTimeout(messageTimeoutRef.current);
      messageTimeoutRef.current = null;
    }
    setUpdateStatusMessage(null);
    setIsUpdateSuccess(false);
    setQuantityErrorMessage(null); // Clear quantity error message as well
  }, []);

  const fetchProductDetails = useCallback(async (productId: string) => {
    setLoading(true);
    setError(null);
    setProduct(null); // Clear product before fetching new one
    clearStatusMessage(); // Clear any update status from previous view
    setQuantityErrorMessage(null); // Clear quantity error when fetching new product

    try {
      const fetchedProduct = await marketplaceService.fetchProduct(productId);
      setProduct(fetchedProduct);
      // Initialize editable fields when product is fetched
      setEditableStockQuantity(fetchedProduct.stockQuantity);
      setEditableLowStockThreshold(fetchedProduct.lowStockThreshold);
      
      // Initialize selected quantity for checkout based on new product's stock
      if (fetchedProduct.stockQuantity <= 0) {
        setSelectedQuantityForCheckout(0);
        setQuantityErrorMessage('This item is currently out of stock.');
      } else {
        setSelectedQuantityForCheckout(1); // Default to 1 if in stock
        setQuantityErrorMessage(null);
      }

      // Fetch stock history for the product
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const fetchedHistory = await marketplaceService.fetchStockHistory(productId);
        setStockHistory(fetchedHistory);
      } catch (historyErr: any) {
        setHistoryError('Failed to load stock history.');
        console.error('Error fetching stock history:', historyErr);
      } finally {
        setHistoryLoading(false);
      }

    } catch (err: any) {
      if (err.message === 'Product not found.') {
        setError('No product found with that ID. Please try again.');
      } else {
        setError('Failed to load product details. Please check your connection and try again.');
      }
      console.error('Error fetching product:', err);
      setStockHistory([]); // Clear history if product not found or error
      setQuantityErrorMessage(null); // Clear any quantity error
      setSelectedQuantityForCheckout(0); // If product not found, no quantity can be selected
    } finally {
      setLoading(false);
    }
  }, [clearStatusMessage]);

  useEffect(() => {
    fetchProductDetails(activeProductId);
    // Cleanup timeout on component unmount
    return () => {
      clearStatusMessage(); // Ensure timeout is cleared on unmount
    };
  }, [activeProductId, fetchProductDetails, clearStatusMessage]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      setActiveProductId(searchTerm.trim());
    } else {
      setActiveProductId('prod_xyz123'); // Revert to initial mock product ID
    }
    clearStatusMessage(); // Clear update status on new search
  };

  const handleFetchLatest = useCallback(() => {
    clearStatusMessage(); // Clear any messages before re-fetching
    fetchProductDetails(activeProductId);
  }, [clearStatusMessage, fetchProductDetails, activeProductId]);

  const getStockStatus = () => {
    if (!product) return { text: 'Unknown', className: 'bg-gray-400' };
    if (product.stockQuantity <= 0) {
      return { text: 'Out of Stock', className: 'bg-red-500' };
    } else if (product.stockQuantity <= product.lowStockThreshold) {
      return { text: `Low Stock (${product.stockQuantity})`, className: 'bg-orange-500' };
    } else {
      return { text: `In Stock (${product.stockQuantity})`, className: 'bg-green-500' };
    }
  };

  const stockStatus = getStockStatus();

  const handleStockQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    setEditableStockQuantity(isNaN(value) ? 0 : value);
    clearStatusMessage(); // Clear update status when input changes
  };

  const handleLowStockThresholdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    setEditableLowStockThreshold(isNaN(value) ? 0 : value);
    clearStatusMessage(); // Clear update status when input changes
  };

  const handleQuantityForCheckoutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = parseInt(e.target.value, 10);
    if (!product) return;

    let newQty = inputValue;
    let currentError: string | null = null;

    if (isNaN(inputValue) || inputValue < 1) {
      newQty = 1; // Clamp to 1 for state, but show error
      currentError = 'Quantity must be at least 1.';
    } else if (inputValue > product.stockQuantity) {
      newQty = product.stockQuantity; // Clamp to max stock for state, but show error
      currentError = `Cannot order more than ${product.stockQuantity} items.`;
    }

    setQuantityErrorMessage(currentError);
    setSelectedQuantityForCheckout(newQty);
  };

  const handleShowConfirmDialog = () => {
    if (product) {
      clearStatusMessage(); // Clear any previous status before showing dialog

      // Basic validation before showing dialog
      if (editableStockQuantity < 0 || editableLowStockThreshold < 0) {
        setUpdateStatusMessage('Stock quantity and low stock threshold cannot be negative.');
        setIsUpdateSuccess(false);
        messageTimeoutRef.current = window.setTimeout(clearStatusMessage, 5000); // Clear error after 5 seconds
        return;
      }
      if (editableLowStockThreshold > editableStockQuantity) {
        setUpdateStatusMessage('Low stock threshold cannot be greater than stock quantity.');
        setIsUpdateSuccess(false);
        messageTimeoutRef.current = window.setTimeout(clearStatusMessage, 5000); // Clear error after 5 seconds
        return;
      }
      
      setShowConfirmDialog(true);
    }
  };

  const handleConfirmUpdateStock = useCallback(async () => {
    if (!product) return;

    setIsUpdatingStock(true);
    clearStatusMessage(); // Clear messages before starting update
    setShowConfirmDialog(false); // Close dialog immediately

    try {
      const updatedProduct = await marketplaceService.updateProductStock(
        product.id,
        editableStockQuantity,
        editableLowStockThreshold
      );
      setProduct(updatedProduct); // Update the product state with the new data
      setUpdateStatusMessage('Stock updated successfully!');
      setIsUpdateSuccess(true);
      messageTimeoutRef.current = window.setTimeout(clearStatusMessage, 3000); // Clear success message after 3 seconds

      // Re-validate and adjust selected quantity for checkout based on new stock
      if (updatedProduct.stockQuantity <= 0) {
        setSelectedQuantityForCheckout(0);
        setQuantityErrorMessage('This item is currently out of stock.');
      } else if (selectedQuantityForCheckout > updatedProduct.stockQuantity) {
        setSelectedQuantityForCheckout(updatedProduct.stockQuantity);
        setQuantityErrorMessage(`Quantity adjusted to available stock: ${updatedProduct.stockQuantity}.`);
        messageTimeoutRef.current = window.setTimeout(clearStatusMessage, 5000); // Clear adjustment message
      } else {
        setQuantityErrorMessage(null); // Clear any previous quantity error
      }

      // Re-fetch history after successful update
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const newHistory = await marketplaceService.fetchStockHistory(product.id);
        setStockHistory(newHistory);
      } catch (historyErr: any) {
        setHistoryError('Failed to refresh stock history after update.');
        console.error('Error refreshing stock history:', historyErr);
      } finally {
        setHistoryLoading(false);
      }

    } catch (err: any) {
      setUpdateStatusMessage(err.message || 'Failed to update stock. Please try again.');
      setIsUpdateSuccess(false);
      messageTimeoutRef.current = window.setTimeout(clearStatusMessage, 5000); // Clear error after 5 seconds
      console.error('Error updating stock:', err);
    } finally {
      setIsUpdatingStock(false);
    }
  }, [product, editableStockQuantity, editableLowStockThreshold, clearStatusMessage, selectedQuantityForCheckout]);

  const handleCancelUpdateStock = useCallback(() => {
    setShowConfirmDialog(false);
    // Revert editable fields to current product values if canceled
    if (product) {
      setEditableStockQuantity(product.stockQuantity);
      setEditableLowStockThreshold(product.lowStockThreshold);
    }
    clearStatusMessage(); // Clear any update status
  }, [product, clearStatusMessage]);

  const isUpdateStockButtonDisabled =
    isUpdatingStock ||
    !product ||
    editableStockQuantity < 0 ||
    editableLowStockThreshold < 0 ||
    (product &&
      product.stockQuantity === editableStockQuantity &&
      product.lowStockThreshold === editableLowStockThreshold);

  const isAddToCartButtonDisabled =
    !product ||
    product.stockQuantity <= 0 ||
    selectedQuantityForCheckout < 1 ||
    selectedQuantityForCheckout > product.stockQuantity ||
    quantityErrorMessage !== null; // Disable if there's a quantity error

  return (
    <div className="flex flex-col gap-6 p-4">
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by Product ID (e.g., prod_xyz123)"
          aria-label="Search for product by ID"
          className="flex-grow p-2 border border-gray-300 rounded-md shadow-sm focus:border-blue-500 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
        >
          Search
        </button>
        <button
          type="button"
          onClick={handleFetchLatest}
          disabled={loading || isUpdatingStock || !product}
          className={`py-2 px-4 rounded-md text-white font-semibold transition duration-300 ease-in-out
            ${loading || isUpdatingStock || !product
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-opacity-50'
            }`}
          aria-label="Fetch latest product details"
        >
          Fetch Latest
        </button>
      </form>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <p className="text-red-500 text-center">{error}</p>
      ) : product ? (
        <div className="flex flex-col md:flex-row gap-6">
          <div className="md:w-1/2">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-auto rounded-lg shadow-md object-cover"
            />
          </div>
          <div className="md:w-1/2 flex flex-col justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">{product.name}</h2>
              <p className="text-gray-700 mb-4">{product.description}</p>
              <p className="text-xl font-bold text-blue-600 mb-4">${product.price.toFixed(2)}</p>
              
              {/* Quantity for Purchase */}
              <div className="mt-4">
                <div className="flex items-center gap-4">
                  <label htmlFor="quantityForCheckout" className="text-base font-medium text-gray-700">
                    Quantity:
                  </label>
                  <input
                    type="number"
                    id="quantityForCheckout"
                    value={selectedQuantityForCheckout}
                    onChange={handleQuantityForCheckoutChange}
                    min="1"
                    max={product.stockQuantity}
                    className="w-20 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm p-2 text-center"
                    disabled={product.stockQuantity <= 0 || isUpdatingStock}
                    aria-label="Select quantity for purchase"
                  />
                </div>
                {quantityErrorMessage && (
                  <p className="text-red-500 text-sm mt-1" role="alert" aria-live="polite">
                    {quantityErrorMessage}
                  </p>
                )}
              </div>

              {/* Stock Indicator */}
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-white mt-4 ${stockStatus.className}`}
                aria-live="polite"
              >
                {stockStatus.text}
              </span>

              {/* Stock Update Section */}
              <div className="mt-6 p-4 border rounded-md bg-gray-50">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Manage Stock</h3>
                <div className="space-y-3">
                  <div>
                    <label htmlFor="stockQuantity" className="block text-sm font-medium text-gray-700">
                      Stock Quantity:
                    </label>
                    <input
                      type="number"
                      id="stockQuantity"
                      value={editableStockQuantity}
                      onChange={handleStockQuantityChange}
                      min="0"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2"
                      disabled={isUpdatingStock}
                      aria-label="Edit stock quantity"
                    />
                  </div>
                  <div>
                    <label htmlFor="lowStockThreshold" className="block text-sm font-medium text-gray-700">
                      Low Stock Threshold:
                    </label>
                    <input
                      type="number"
                      id="lowStockThreshold"
                      value={editableLowStockThreshold}
                      onChange={handleLowStockThresholdChange}
                      min="0"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2"
                      disabled={isUpdatingStock}
                      aria-label="Edit low stock threshold"
                    />
                  </div>
                  {updateStatusMessage && (
                    <p
                      className={`text-sm mt-2 ${isUpdateSuccess ? 'text-green-600' : 'text-red-500'}`}
                      role={isUpdateSuccess ? "status" : "alert"}
                      aria-live="polite"
                    >
                      {updateStatusMessage}
                    </p>
                  )}
                  <button
                    onClick={handleShowConfirmDialog}
                    disabled={isUpdateStockButtonDisabled}
                    className={`w-full py-2 px-4 rounded-md text-white font-semibold transition duration-300 ease-in-out
                      ${isUpdateStockButtonDisabled
                        ? 'bg-gray-400 cursor-not-allowed'
                        : 'bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50'
                      }`}
                      aria-label="Update product stock"
                  >
                    {isUpdatingStock ? (
                      <LoadingSpinner />
                    ) : (
                      'Update Stock'
                    )}
                  </button>
                </div>
              </div>

              {/* Stock Change History */}
              <div className="mt-6 p-4 border rounded-md bg-gray-50">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Stock Change History</h3>
                {historyLoading ? (
                  <LoadingSpinner />
                ) : historyError ? (
                  <p className="text-red-500 text-sm">{historyError}</p>
                ) : stockHistory.length === 0 ? (
                  <p className="text-gray-600 text-sm">No stock changes recorded yet.</p>
                ) : (
                  <ul className="space-y-3 max-h-60 overflow-y-auto pr-2"> {/* Added pr-2 for scrollbar spacing */}
                    {stockHistory.map((entry, index) => (
                      <li key={index} className="bg-white p-3 rounded-md shadow-sm text-sm">
                        <p className="font-medium text-gray-800">
                          Changed by: <span className="text-blue-600">{entry.changedBy}</span>
                        </p>
                        <p className="text-gray-700">
                          Quantity: {entry.oldStockQuantity} &rarr;{' '}
                          <span className="font-semibold">{entry.newStockQuantity}</span>
                        </p>
                        <p className="text-gray-700">
                          Threshold: {entry.oldLowStockThreshold} &rarr;{' '}
                          <span className="font-semibold">{entry.newLowStockThreshold}</span>
                        </p>
                        <p className="text-gray-500 text-xs mt-1">
                          {new Date(entry.timestamp).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <button
              onClick={() => onSelectProduct(product, selectedQuantityForCheckout)}
              disabled={isAddToCartButtonDisabled}
              className={`mt-6 w-full py-3 px-4 rounded-md text-white font-semibold transition duration-300 ease-in-out
                ${isAddToCartButtonDisabled
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50'
                }`}
            >
              {product.stockQuantity <= 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
          </div>
        </div>
      ) : (
        <p className="text-center text-gray-600">No product information available.</p>
      )}

      <ConfirmationDialog
        isOpen={showConfirmDialog}
        title="Confirm Stock Update"
        message={
          <>
            Are you sure you want to update the stock for "<b>{product?.name}</b>"?
            <br />
            New Stock Quantity: <b>{editableStockQuantity}</b>
            <br />
            New Low Stock Threshold: <b>{editableLowStockThreshold}</b>
          </>
        }
        onConfirm={handleConfirmUpdateStock}
        onCancel={handleCancelUpdateStock}
        confirmButtonText="Yes, Update"
        confirmButtonClass="bg-green-600 hover:bg-green-700"
      />
    </div>
  );
};