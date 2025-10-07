import React, { useState, useEffect } from 'react';
import { X, ChevronRight, ChevronLeft } from 'lucide-react';
import { 
  SUPPORTED_CURRENCIES, 
  calculateTotalCostInINR, 
  getCurrentExchangeRate 
} from '../utils/currency';
import { getApiBaseUrl } from '../utils/api';

interface Client {
  id: string;
  name: string;
}

interface Vendor {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

interface MultiStepLicenseFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function MultiStepLicenseForm({ isOpen, onClose, onSuccess }: MultiStepLicenseFormProps) {
  const [step, setStep] = useState(1);
  const [clients, setClients] = useState<Client[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);

  // Step 1: Client Information
  const [selectedClientId, setSelectedClientId] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [toolName, setToolName] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [version, setVersion] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('INR');
  const [costPerUser, setCostPerUser] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [expirationDate, setExpirationDate] = useState('');

  // Step 2: Vendor Information
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [newVendorName, setNewVendorName] = useState('');
  const [vendorContact, setVendorContact] = useState('');
  const [vendorEmail, setVendorEmail] = useState('');
  const [vendorPhone, setVendorPhone] = useState('');
  const [vendorAddress, setVendorAddress] = useState('');
  const [vendorWebsite, setVendorWebsite] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [totalCostINR, setTotalCostINR] = useState<number>(0);

  const getCurrentCurrency = () => {
    return SUPPORTED_CURRENCIES.find(c => c.code === selectedCurrency) || SUPPORTED_CURRENCIES[0];
  };

  const calculateTotalCost = () => {
    const cost = parseFloat(costPerUser) || 0;
    const qty = parseInt(quantity) || 0;
    return cost * qty;
  };

  const updateExchangeRate = async () => {
    try {
      if (selectedCurrency === 'INR') {
        setExchangeRate(1);
        return;
      }
      
      const rate = await getCurrentExchangeRate(selectedCurrency, 'INR');
      setExchangeRate(rate);
    } catch (err) {
      console.error('Error fetching exchange rate:', err);
      const fallbackRates = { USD: 83.50, AED: 22.74 };
      setExchangeRate(fallbackRates[selectedCurrency as keyof typeof fallbackRates] || 1);
    }
  };

  const calculateTotalCosts = async () => {
    const cost = parseFloat(costPerUser) || 0;
    const qty = parseInt(quantity) || 0;
    
    if (cost > 0 && qty > 0) {
      try {
        const totalINR = await calculateTotalCostInINR(cost, qty, selectedCurrency);
        setTotalCostINR(totalINR);
      } catch (err) {
        console.error('Error calculating total cost in INR:', err);
        setTotalCostINR(cost * qty * exchangeRate);
      }
    } else {
      setTotalCostINR(0);
    }
  };

  const resetForm = () => {
    setStep(1);
    setSelectedClientId('');
    setSelectedCurrency('INR');
    setInvoiceNo('');
    setToolName('');
    setMake('');
    setModel('');
    setVersion('');
    setCostPerUser('');
    setQuantity('1');
    setPurchaseDate(new Date().toISOString().split('T')[0]);
    setExpirationDate('');
    setSelectedVendorId('');
    setNewVendorName('');
    setVendorContact('');
    setVendorEmail('');
    setVendorPhone('');
    setVendorAddress('');
    setVendorWebsite('');
    setError(null);
    setExchangeRate(1);
    setTotalCostINR(0);
  };

  useEffect(() => {
    if (isOpen) {
      fetchClients();
      fetchVendors();
      updateExchangeRate();
    }
  }, [isOpen]);

  useEffect(() => {
    updateExchangeRate();
  }, [selectedCurrency]);

  useEffect(() => {
    calculateTotalCosts();
  }, [costPerUser, quantity, selectedCurrency, exchangeRate]);

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const fetchClients = async () => {
    try {
      const response = await fetch(`${getApiBaseUrl()}/clients`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch clients');
      }

      setClients(result.data || []);
    } catch (err) {
      console.error('Error fetching clients:', err);
    }
  };

  const fetchVendors = async () => {
    try {
      const response = await fetch(`${getApiBaseUrl()}/vendors`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch vendors');
      }

      setVendors(result.data || []);
    } catch (err) {
      console.error('Error fetching vendors:', err);
    }
  };

  const handleNextStep = () => {
    if (step === 1) {
      // Validate Step 1
      if (!toolName) {
        setError('Tool Name is required');
        return;
      }
      if (!costPerUser || parseFloat(costPerUser) <= 0) {
        setError('Cost per User is required and must be greater than 0');
        return;
      }
      if (!quantity || parseInt(quantity) <= 0) {
        setError('Number of Licenses is required and must be greater than 0');
        return;
      }
      if (!purchaseDate) {
        setError('Purchase Date is required');
        return;
      }
      if (!expirationDate) {
        setError('Expiration Date is required');
        return;
      }
      setError(null);
      setStep(2);
    }
  };

  const handlePrevStep = () => {
    if (step === 2) {
      setStep(1);
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Validate vendor selection
      if (!selectedVendorId) {
        setError('Please select a vendor or create a new one');
        setLoading(false);
        return;
      }

      let vendorId = selectedVendorId;

      // Create new vendor if selected
      if (selectedVendorId === 'new') {
        if (!newVendorName || newVendorName.trim() === '') {
          setError('Vendor name is required when creating a new vendor');
          setLoading(false);
          return;
        }

        const vendorData = {
          name: newVendorName.trim(),
          contact_person: vendorContact.trim() || null,
          email: vendorEmail.trim() || null,
          phone: vendorPhone.trim() || null,
          address: vendorAddress.trim() || null,
          website: vendorWebsite.trim() || null
        };

        const vendorResponse = await fetch(`${getApiBaseUrl()}/vendors`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(vendorData),
        });

        const vendorResult = await vendorResponse.json();
        
        if (!vendorResult.success) {
          throw new Error(vendorResult.error || 'Failed to create vendor');
        }

        vendorId = vendorResult.data.id;
      }

      const totalCost = calculateTotalCost();
      const totalCostInINRValue = await calculateTotalCostInINR(parseFloat(costPerUser), parseInt(quantity), selectedCurrency);

      const licenseData = {
        client_id: selectedClientId || null,
        vendor_id: vendorId || null,
        invoice_number: invoiceNo.trim() || null,
        tool_name: toolName,
        make,
        model,
        version,
        cost_per_user: parseFloat(costPerUser),
        quantity: parseInt(quantity),
        total_cost: totalCost,
        total_cost_inr: totalCostInINRValue,
        purchase_date: purchaseDate,
        expiration_date: expirationDate,
        currency_code: selectedCurrency,
        original_amount: totalCost
      };

      const response = await fetch(`${getApiBaseUrl()}/licenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(licenseData),
      });
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to create license purchase');
      }

      onSuccess();
      onClose();
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create license purchase');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-dark-800 rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              {step === 1 ? 'Step 1: Client Information' : 'Step 2: Vendor Information'}
            </h2>
            <div className="flex items-center space-x-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === 1 ? 'bg-blue-600 text-white' : 'bg-green-600 text-white'
              }`}>
                1
              </div>
              <ChevronRight className="h-4 w-4 text-gray-400" />
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === 2 ? 'bg-blue-600 text-white' : 'bg-gray-300 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
              }`}>
                2
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300" aria-label="Close modal">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 p-3 rounded-md mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 ? (
            <>
              {/* Step 1: Client Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="clientId" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Client
                  </label>
                  <select
                    id="clientId"
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                  >
                    <option value="">Select a client (optional)</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="invoiceNo" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Invoice Number (Optional)
                  </label>
                  <input
                    id="invoiceNo"
                    type="text"
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                    placeholder="Enter invoice number"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="toolName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Tool Name *
                </label>
                <input
                  id="toolName"
                  type="text"
                  value={toolName}
                  onChange={(e) => setToolName(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="make" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Make
                  </label>
                  <input
                    id="make"
                    type="text"
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                  />
                </div>

                <div>
                  <label htmlFor="model" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Model
                  </label>
                  <input
                    id="model"
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                  />
                </div>

                <div>
                  <label htmlFor="version" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Version
                  </label>
                  <input
                    id="version"
                    type="text"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="costPerUser" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Cost per User *
                  </label>
                  <div className="mt-1">
                    <select
                      value={selectedCurrency}
                      onChange={(e) => setSelectedCurrency(e.target.value)}
                      className="mb-2 w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                    >
                      {SUPPORTED_CURRENCIES.map((currency) => (
                        <option key={currency.code} value={currency.code}>
                          {currency.name} ({currency.symbol})
                        </option>
                      ))}
                    </select>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-400 text-sm pointer-events-none">
                        {getCurrentCurrency()?.symbol || '₹'}
                      </span>
                      <input
                        id="costPerUser"
                        type="number"
                        step="0.01"
                        min="0"
                        value={costPerUser}
                        onChange={(e) => setCostPerUser(e.target.value)}
                        className="pl-8 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                        placeholder="0.00"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Number of Licenses *
                  </label>
                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="purchaseDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Purchase Date *
                  </label>
                  <input
                    id="purchaseDate"
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => {
                      setPurchaseDate(e.target.value);
                      const newPurchaseDate = new Date(e.target.value);
                      const currentExpiration = new Date(expirationDate);
                      if (currentExpiration < newPurchaseDate) {
                        setExpirationDate('');
                      }
                    }}
                    max={new Date().toISOString().split('T')[0]}
                    className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="expirationDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Expiration Date *
                  </label>
                  <input
                    id="expirationDate"
                    type="date"
                    value={expirationDate}
                    onChange={(e) => setExpirationDate(e.target.value)}
                    min={purchaseDate}
                    className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200 dark:border-dark-600">
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-gray-700 dark:text-gray-300">Total Amount ({selectedCurrency}):</span>
                    <span className="font-bold text-gray-900 dark:text-gray-100">{getCurrentCurrency()?.symbol}{calculateTotalCost().toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-gray-700 dark:text-gray-300">Total Amount (INR):</span>
                    <span className="font-bold text-gray-900 dark:text-gray-100">₹{totalCostINR.toFixed(2)}</span>
                  </div>
                  {selectedCurrency !== 'INR' && (
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Exchange Rate: 1 {selectedCurrency} = ₹{exchangeRate.toFixed(2)}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="flex items-center space-x-2 bg-blue-600 dark:bg-blue-500 text-white py-2 px-6 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Step 2: Vendor Information */}
              <div>
                <label htmlFor="vendorId" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Select Vendor *
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                  Please select an existing vendor or create a new one to continue
                </p>
                <select
                  id="vendorId"
                  value={selectedVendorId}
                  onChange={(e) => setSelectedVendorId(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                  required
                >
                  <option value="">-- Select a vendor --</option>
                  {vendors.map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.name}
                    </option>
                  ))}
                  <option value="new">+ Add New Vendor</option>
                </select>
              </div>

              {selectedVendorId === 'new' && (
                <>
                  <div>
                    <label htmlFor="newVendorName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Vendor Name *
                    </label>
                    <input
                      id="newVendorName"
                      type="text"
                      value={newVendorName}
                      onChange={(e) => setNewVendorName(e.target.value)}
                      className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="vendorContact" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Contact Person
                      </label>
                      <input
                        id="vendorContact"
                        type="text"
                        value={vendorContact}
                        onChange={(e) => setVendorContact(e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                      />
                    </div>

                    <div>
                      <label htmlFor="vendorEmail" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Email
                      </label>
                      <input
                        id="vendorEmail"
                        type="email"
                        value={vendorEmail}
                        onChange={(e) => setVendorEmail(e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="vendorPhone" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Phone
                      </label>
                      <input
                        id="vendorPhone"
                        type="tel"
                        value={vendorPhone}
                        onChange={(e) => setVendorPhone(e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                      />
                    </div>

                    <div>
                      <label htmlFor="vendorWebsite" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Website
                      </label>
                      <input
                        id="vendorWebsite"
                        type="url"
                        value={vendorWebsite}
                        onChange={(e) => setVendorWebsite(e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                        placeholder="https://example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="vendorAddress" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Address
                    </label>
                    <textarea
                      id="vendorAddress"
                      value={vendorAddress}
                      onChange={(e) => setVendorAddress(e.target.value)}
                      rows={3}
                      className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="flex items-center space-x-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 py-2 px-6 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-blue-600 dark:bg-blue-500 text-white py-2 px-6 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Creating...' : 'Add License'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

export default MultiStepLicenseForm;
