import React, { useState } from 'react';
import { User, BankDetails } from '../types';
import { MockAPI } from '../services/mockBackend';

interface ProfileProps {
  user: User;
  setUser: (user: User) => void;
}

export const Profile: React.FC<ProfileProps> = ({ user, setUser }) => {
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState({
    fullName: user.fullName,
    phone: user.phone || '',
  });

  const [bankData, setBankData] = useState<BankDetails>({
    bankName: user.bankDetails?.bankName || '',
    accountName: user.bankDetails?.accountName || '',
    accountNumber: user.bankDetails?.accountNumber || '',
  });

  // Construct the referral link based on the current environment
  const baseUrl = window.location.href.split('#')[0];
  const referralLink = `${baseUrl}#/auth?ref=${user.referralCode}`;
  const shareText = `Join MicroGigs and earn money completing simple tasks! Use my code ${user.referralCode} to get a bonus.`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setSuccessMsg('Referral link copied to clipboard!');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const validatePhone = (phone: string) => {
    // E.164 format: + followed by 7-15 digits
    const phoneRegex = /^\+[1-9]\d{7,14}$/;
    return phoneRegex.test(phone);
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    if (formData.phone && !validatePhone(formData.phone)) {
      setErrorMsg('Invalid phone number format. Please use E.164 format (e.g., +14155550123).');
      setLoading(false);
      return;
    }

    try {
      const updatedUser = await MockAPI.updateUser(user.id, {
        fullName: formData.fullName,
        phone: formData.phone,
      });
      setUser(updatedUser);
      setSuccessMsg('Profile updated successfully.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleBankUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const updatedUser = await MockAPI.updateUser(user.id, {
        bankDetails: bankData,
      });
      setUser(updatedUser);
      setSuccessMsg('Bank details updated successfully.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update bank details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Profile</h1>

      {successMsg && (
        <div className="bg-green-50 dark:bg-green-900/30 border-l-4 border-green-400 p-4">
          <div className="flex">
            <div className="ml-3">
              <p className="text-sm text-green-700 dark:text-green-300">{successMsg}</p>
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 dark:bg-red-900/30 border-l-4 border-red-400 p-4">
          <div className="flex">
            <div className="ml-3">
              <p className="text-sm text-red-700 dark:text-red-300">{errorMsg}</p>
            </div>
          </div>
        </div>
      )}

      {/* Referral Section */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden transition-colors">
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-5 sm:px-6 text-white">
          <h3 className="text-lg leading-6 font-bold">Refer & Earn</h3>
          <p className="mt-1 max-w-2xl text-sm text-purple-100">
            Share your unique link. You earn ₦200, your friend earns ₦100!
          </p>
        </div>
        <div className="px-4 py-5 sm:p-6 space-y-6">
          
          {/* Link Box */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Your Unique Referral Link</label>
            <div className="mt-1 flex rounded-md shadow-sm">
              <input
                type="text"
                readOnly
                value={referralLink}
                className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-l-md border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-sm text-gray-500 dark:text-gray-300 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center px-4 py-2 border border-l-0 border-gray-300 dark:border-gray-600 rounded-r-md bg-white dark:bg-gray-600 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-500 hover:text-blue-600 transition-colors"
              >
                Copy
              </button>
            </div>
          </div>

          {/* Share Buttons */}
          <div>
            <p className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Share directly via</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <a 
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(referralLink)}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#1DA1F2] hover:bg-[#1a91da] transition-colors"
              >
                Twitter
              </a>
              <a 
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#4267B2] hover:bg-[#365899] transition-colors"
              >
                Facebook
              </a>
              <a 
                href={`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + referralLink)}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#25D366] hover:bg-[#128c7e] transition-colors"
              >
                WhatsApp
              </a>
              <a 
                href={`mailto:?subject=${encodeURIComponent("Join MicroGigs & Earn Money!")}&body=${encodeURIComponent(shareText + '\n\n' + referralLink)}`}
                className="flex items-center justify-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                Email
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden transition-colors">
        <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
          <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Personal Information</h3>
          <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">Update your personal details here.</p>
        </div>
        <div className="px-4 py-5 sm:p-6">
          <form onSubmit={handleProfileUpdate} className="space-y-6">
            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
              <div className="sm:col-span-3">
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email (Read Only)</label>
                <div className="mt-1">
                  <input type="text" disabled value={user.email} className="bg-gray-100 dark:bg-gray-900 block w-full border border-gray-300 dark:border-gray-700 rounded-md shadow-sm py-2 px-3 focus:outline-none sm:text-sm text-gray-500 dark:text-gray-500 cursor-not-allowed" />
                </div>
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="role" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Account Type</label>
                <div className="mt-1">
                  <span className="inline-flex items-center px-3 py-2 rounded-md text-sm font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                    {user.role}
                  </span>
                </div>
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Full Name</label>
                <div className="mt-1">
                  <input
                    type="text"
                    name="fullName"
                    id="fullName"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone Number</label>
                <div className="mt-1">
                  <input
                    type="text"
                    name="phone"
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    placeholder="+14155550123"
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Format: +[Country Code][Number] (e.g., +14155550123)</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="ml-3 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
              >
                {loading ? 'Saving...' : 'Save Personal Info'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden transition-colors">
        <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
          <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Bank Details</h3>
          <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">Used for processing your withdrawals.</p>
        </div>
        <div className="px-4 py-5 sm:p-6">
          <form onSubmit={handleBankUpdate} className="space-y-6">
            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
              <div className="sm:col-span-6">
                <label htmlFor="bankName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Bank Name</label>
                <div className="mt-1">
                  <input
                    type="text"
                    name="bankName"
                    id="bankName"
                    value={bankData.bankName}
                    onChange={(e) => setBankData({ ...bankData, bankName: e.target.value })}
                    className="block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    placeholder="e.g. Chase, Wells Fargo, PayPal"
                  />
                </div>
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="accountName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Account Name</label>
                <div className="mt-1">
                  <input
                    type="text"
                    name="accountName"
                    id="accountName"
                    value={bankData.accountName}
                    onChange={(e) => setBankData({ ...bankData, accountName: e.target.value })}
                    className="block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="accountNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Account Number</label>
                <div className="mt-1">
                  <input
                    type="text"
                    name="accountNumber"
                    id="accountNumber"
                    value={bankData.accountNumber}
                    onChange={(e) => setBankData({ ...bankData, accountNumber: e.target.value })}
                    className="block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="ml-3 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 transition-colors"
              >
                {loading ? 'Saving...' : 'Save Bank Details'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};