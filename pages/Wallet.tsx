import React, { useEffect, useState } from 'react';
import { User, Transaction, TransactionType, SystemSettings } from '../types';
import { MockAPI } from '../services/mockBackend';
import { motion, AnimatePresence } from 'framer-motion';

interface WalletProps {
  user: User;
  refreshUser: () => void;
}

export const Wallet: React.FC<WalletProps> = ({ user, refreshUser }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw' | 'history'>('history');
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  
  // Forms
  const [amount, setAmount] = useState('');
  const [bankDetails, setBankDetails] = useState(
    user.bankDetails ? `${user.bankDetails.bankName}, ${user.bankDetails.accountNumber}, ${user.bankDetails.accountName}` : ''
  );
  const [loading, setLoading] = useState(false);
  const [paymentGateway, setPaymentGateway] = useState<'flutterwave' | 'paystack'>('flutterwave');

  useEffect(() => {
    MockAPI.getTransactions(user.id).then(setTransactions);
    MockAPI.getSystemSettings().then(setSettings);
  }, [user.id, activeTab]);

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Simulate external payment gateway redirect delay
      await new Promise(r => setTimeout(r, 2000));
      
      await MockAPI.fundWallet(parseFloat(amount));
      alert(`Deposit successful via ${paymentGateway === 'flutterwave' ? 'Flutterwave' : 'Paystack'}!`);
      setAmount('');
      refreshUser();
      setActiveTab('history');
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await MockAPI.requestWithdrawal(parseFloat(amount), bankDetails);
      alert('Withdrawal request submitted! Waiting for admin approval.');
      setAmount('');
      refreshUser();
      setActiveTab('history');
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const minDeposit = settings?.depositMinimum || 500;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto"
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden mb-6 transition-colors">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-lg font-medium opacity-80">Current Balance</h2>
              <div className="text-4xl font-bold mt-2">₦{user.balance.toLocaleString()}</div>
            </div>
            <div className="text-right">
               <div className="text-sm opacity-75">Referral Code</div>
               <div className="text-xl font-mono font-bold bg-white/20 px-3 py-1 rounded mt-1">{user.referralCode}</div>
               <div className="text-xs mt-1 opacity-75">Share to earn ₦200 per user!</div>
            </div>
          </div>
        </div>
        <div className="flex border-b border-gray-200 dark:border-gray-700 relative">
           {['history', 'deposit', 'withdraw'].map((tab) => (
             <button 
              key={tab}
              onClick={() => setActiveTab(tab as any)} 
              className={`flex-1 py-4 text-center font-medium text-sm transition-colors relative z-10 ${activeTab === tab ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}
             >
                {tab === 'history' && 'Transaction History'}
                {tab === 'deposit' && 'Deposit Funds'}
                {tab === 'withdraw' && 'Withdraw'}
                {activeTab === tab && (
                  <motion.div 
                    layoutId="tab-indicator"
                    className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 dark:bg-blue-400"
                  />
                )}
             </button>
           ))}
        </div>

        <div className="p-6 bg-white dark:bg-gray-800 transition-colors overflow-hidden min-h-[400px]">
          <AnimatePresence mode="wait">
          {activeTab === 'history' && (
             <motion.div 
               key="history"
               initial={{ opacity: 0, x: -20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: 20 }}
               className="flow-root"
             >
               <ul className="-my-5 divide-y divide-gray-200 dark:divide-gray-700">
                 {transactions.length === 0 && <p className="text-center text-gray-500 dark:text-gray-400 py-4">No transactions yet.</p>}
                 {transactions.map((tx) => (
                   <li key={tx.id} className="py-4">
                     <div className="flex items-center space-x-4">
                       <div className="flex-1 min-w-0">
                         <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{tx.description}</p>
                         <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{new Date(tx.createdAt).toLocaleString()} • <span className="font-mono">{tx.reference}</span></p>
                       </div>
                       <div className={`inline-flex items-center text-sm font-bold ${tx.type === TransactionType.CREDIT ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                         {tx.type === TransactionType.CREDIT ? '+' : '-'}₦{tx.amount.toLocaleString()}
                       </div>
                     </div>
                   </li>
                 ))}
               </ul>
             </motion.div>
          )}

          {activeTab === 'deposit' && (
            <motion.div
               key="deposit"
               initial={{ opacity: 0, x: -20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: 20 }}
            >
            <form onSubmit={handleDeposit} className="max-w-sm mx-auto space-y-4">
               <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Select Payment Method</label>
                  <div className="grid grid-cols-2 gap-4">
                     <div 
                        onClick={() => setPaymentGateway('flutterwave')}
                        className={`cursor-pointer border rounded p-3 flex flex-col items-center justify-center transition-all ${paymentGateway === 'flutterwave' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' : 'border-gray-200 dark:border-gray-600'}`}
                     >
                        <span className="font-bold text-gray-800 dark:text-white">Flutterwave</span>
                     </div>
                     <div 
                        onClick={() => setPaymentGateway('paystack')}
                        className={`cursor-pointer border rounded p-3 flex flex-col items-center justify-center transition-all ${paymentGateway === 'paystack' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' : 'border-gray-200 dark:border-gray-600'}`}
                     >
                        <span className="font-bold text-blue-400">Paystack</span>
                     </div>
                  </div>
               </div>

               <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Amount to Deposit (₦)</label>
                 <input 
                    type="number" 
                    min={minDeposit} 
                    required 
                    value={amount} 
                    onChange={e => setAmount(e.target.value)} 
                    className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder={`Minimum ${minDeposit}`}
                 />
               </div>

               <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded text-xs text-yellow-800 dark:text-yellow-200">
                 Note: This is a demo. No real money will be deducted.
               </div>

               <button 
                 disabled={loading} 
                 className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${paymentGateway === 'paystack' ? 'bg-[#0BA4DB]' : 'bg-[#f5a623]'} hover:opacity-90 disabled:opacity-50 transition-opacity`}
               >
                 {loading ? 'Redirecting...' : `Pay with ${paymentGateway === 'flutterwave' ? 'Flutterwave' : 'Paystack'}`}
               </button>
            </form>
            </motion.div>
          )}

          {activeTab === 'withdraw' && (
             <motion.div
               key="withdraw"
               initial={{ opacity: 0, x: -20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: 20 }}
            >
             <form onSubmit={handleWithdraw} className="max-w-sm mx-auto space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Amount (₦)</label>
                  <input 
                    type="number" 
                    min="1000" 
                    max={user.balance} 
                    required 
                    value={amount} 
                    onChange={e => setAmount(e.target.value)} 
                    className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3"
                  />
                  <div className="flex justify-between mt-1">
                     <span className="text-xs text-gray-500 dark:text-gray-400">Min withdrawal: ₦1,000.00</span>
                     <span className="text-xs text-gray-500 dark:text-gray-400">Available: ₦{user.balance.toLocaleString()}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Bank Details</label>
                  <textarea 
                    required 
                    value={bankDetails} 
                    onChange={e => setBankDetails(e.target.value)} 
                    className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3" 
                    placeholder="Bank Name, Account Number, Account Name"
                  ></textarea>
                  {user.bankDetails?.accountNumber ? (
                    <button type="button" onClick={() => setBankDetails(`${user.bankDetails?.bankName}, ${user.bankDetails?.accountNumber}, ${user.bankDetails?.accountName}`)} className="text-xs text-blue-600 dark:text-blue-400 mt-1 underline">
                      Autofill Saved Bank Details
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400 mt-1">Go to Profile to save bank details permanently.</span>
                  )}
                </div>
                <button disabled={loading || parseFloat(amount) > user.balance || parseFloat(amount) < 1000} className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                  {loading ? 'Submitting Request...' : 'Request Withdrawal'}
                </button>
             </form>
             </motion.div>
          )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};