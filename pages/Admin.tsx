import React, { useEffect, useState } from 'react';
import { MockAPI } from '../services/mockBackend';
import { User, WithdrawalRequest, Task, SystemSettings, UserPlan, TaskStatus, Submission, SubmissionStatus } from '../types';
import { AnimatePresence, motion } from 'framer-motion';

export const AdminPanel: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'tasks' | 'submissions' | 'withdrawals' | 'settings'>('overview');
  const [taskFilter, setTaskFilter] = useState<'ALL' | 'PENDING' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [submissionFilter, setSubmissionFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [loading, setLoading] = useState(false);
  
  // New state for UI interactions
  const [viewingScreenshot, setViewingScreenshot] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    const t = await MockAPI.getTasks();
    setTasks(t);
    const u = await MockAPI.getUsers();
    setUsers(u);
    const w = await MockAPI.getWithdrawalRequests();
    setWithdrawals(w);
    const s = await MockAPI.getSystemSettings();
    setSettings(s);
    const subs = await MockAPI.getSubmissions(); // Fetch all submissions
    setSubmissions(subs);
  };

  const handleProcessWithdrawal = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await MockAPI.processWithdrawal(id, status);
      loadData(); // Refresh
    } catch (e: any) {
      alert(e.message);
    }
  };

  const toggleSuspension = async (userId: string) => {
    try {
       await MockAPI.toggleUserSuspension(userId);
       loadData();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, status: TaskStatus) => {
    if (status === TaskStatus.REJECTED) {
      if (!window.confirm("Are you sure you want to reject this task? The remaining budget will be refunded to the advertiser.")) return;
    }
    try {
      await MockAPI.adminUpdateTaskStatus(taskId, status);
      loadData();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if(window.confirm("Are you sure you want to delete this task completely?")) {
      await MockAPI.adminDeleteTask(taskId);
      loadData();
    }
  };

  const handleSubmissionReview = async (submissionId: string, status: SubmissionStatus.APPROVED | SubmissionStatus.REJECTED) => {
      // Confirmation mainly for Rejection or changing approved status
      if (status === SubmissionStatus.REJECTED || status === SubmissionStatus.APPROVED) {
         if (!window.confirm(`Confirm ${status} for this submission?`)) return;
      }
      
      setProcessingId(submissionId);
      try {
          await MockAPI.reviewSubmission(submissionId, status);
          await loadData();
      } catch (e: any) {
          alert(e.message);
      } finally {
          setProcessingId(null);
      }
  };

  const handleSettingsSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setLoading(true);
    try {
      await MockAPI.updateSystemSettings(settings);
      alert("System settings updated successfully!");
    } catch(e: any) {
      alert("Failed to update settings");
    } finally {
      setLoading(false);
    }
  }

  const handlePlanChange = (plan: UserPlan, field: string, value: number) => {
    if (!settings) return;
    setSettings({
      ...settings,
      plans: {
        ...settings.plans,
        [plan]: {
          ...settings.plans[plan],
          [field]: value
        }
      }
    });
  }

  const filteredTasks = tasks.filter(t => {
     if (taskFilter === 'ALL') return true;
     if (taskFilter === 'PENDING') return t.status === TaskStatus.PENDING_APPROVAL;
     if (taskFilter === 'ACTIVE') return t.status === TaskStatus.ACTIVE;
     if (taskFilter === 'SUSPENDED') return t.status === TaskStatus.SUSPENDED || t.status === TaskStatus.REJECTED;
     return true;
  });

  const filteredSubmissions = submissions.filter(s => {
      if (submissionFilter === 'ALL') return true;
      return s.status === submissionFilter;
  });

  return (
    <div className="space-y-6">
      {/* Screenshot Modal */}
      <AnimatePresence>
        {viewingScreenshot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-90 p-4 backdrop-blur-sm"
            onClick={() => setViewingScreenshot(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-5xl max-h-[90vh] overflow-auto bg-white dark:bg-gray-800 rounded-lg shadow-2xl p-1" 
              onClick={e => e.stopPropagation()}
            >
               <button
                  onClick={() => setViewingScreenshot(null)}
                  className="absolute top-4 right-4 z-10 bg-white dark:bg-gray-700 text-gray-800 dark:text-white rounded-full p-2 hover:bg-gray-200 dark:hover:bg-gray-600 shadow-lg"
               >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
               </button>
               <img src={viewingScreenshot} alt="Proof Screenshot" className="max-w-full h-auto block rounded" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col sm:flex-row justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 sm:mb-0">Admin Dashboard</h1>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-1 flex space-x-1 overflow-x-auto max-w-full transition-colors custom-scrollbar">
            <button onClick={() => setActiveTab('overview')} className={`whitespace-nowrap px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'overview' ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>Overview</button>
            <button onClick={() => setActiveTab('users')} className={`whitespace-nowrap px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'users' ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>Users</button>
            <button onClick={() => setActiveTab('tasks')} className={`whitespace-nowrap px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'tasks' ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>
              Campaigns {tasks.filter(t => t.status === TaskStatus.PENDING_APPROVAL).length > 0 && <span className="ml-1 px-1.5 py-0.5 bg-yellow-500 text-white text-xs rounded-full">{tasks.filter(t => t.status === TaskStatus.PENDING_APPROVAL).length}</span>}
            </button>
            <button onClick={() => setActiveTab('submissions')} className={`whitespace-nowrap px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'submissions' ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>
              Submissions {submissions.filter(s => s.status === SubmissionStatus.PENDING).length > 0 && <span className="ml-1 px-1.5 py-0.5 bg-yellow-500 text-white text-xs rounded-full">{submissions.filter(s => s.status === SubmissionStatus.PENDING).length}</span>}
            </button>
            <button onClick={() => setActiveTab('withdrawals')} className={`whitespace-nowrap px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'withdrawals' ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>
               Withdrawals {withdrawals.filter(w => w.status === 'PENDING').length > 0 && <span className="ml-1 px-1.5 py-0.5 bg-red-500 text-white text-xs rounded-full">{withdrawals.filter(w => w.status === 'PENDING').length}</span>}
            </button>
            <button onClick={() => setActiveTab('settings')} className={`whitespace-nowrap px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'settings' ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>Settings</button>
        </div>
      </div>
      
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg p-5 transition-colors">
             <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Total Users</dt>
             <dd className="mt-1 text-3xl font-semibold text-gray-900 dark:text-white">{users.length}</dd>
          </div>
          <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg p-5 transition-colors">
             <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Tasks Pending Review</dt>
             <dd className="mt-1 text-3xl font-semibold text-yellow-600 dark:text-yellow-400">{tasks.filter(t => t.status === TaskStatus.PENDING_APPROVAL).length}</dd>
          </div>
          <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg p-5 transition-colors">
             <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Pending Submissions</dt>
             <dd className="mt-1 text-3xl font-semibold text-blue-600 dark:text-blue-400">{submissions.filter(s => s.status === SubmissionStatus.PENDING).length}</dd>
          </div>
          <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg p-5 transition-colors">
             <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Total Payouts</dt>
             <dd className="mt-1 text-3xl font-semibold text-emerald-600 dark:text-emerald-400">
               ₦{withdrawals.filter(w => w.status === 'APPROVED').reduce((acc, w) => acc + w.amount, 0).toLocaleString()}
             </dd>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden transition-colors">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">User Info</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Plan</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Balance</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                         <div className="text-sm font-medium text-gray-900 dark:text-white">{u.fullName}</div>
                         <div className="text-xs text-gray-500 dark:text-gray-400">{u.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                          {u.plan}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">₦{u.balance.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                         <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${u.isSuspended ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'}`}>
                            {u.isSuspended ? 'Banned' : 'Active'}
                         </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                         <button onClick={() => toggleSuspension(u.id)} className={`text-${u.isSuspended ? 'green' : 'red'}-600 hover:text-${u.isSuspended ? 'green' : 'red'}-900 dark:text-${u.isSuspended ? 'green' : 'red'}-400 dark:hover:text-${u.isSuspended ? 'green' : 'red'}-300`}>
                            {u.isSuspended ? 'Unban' : 'Ban'}
                         </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
        </div>
      )}

      {activeTab === 'tasks' && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden transition-colors">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 flex items-center justify-between">
               <h3 className="text-lg font-medium text-gray-900 dark:text-white">Campaign Management</h3>
               <div className="flex space-x-2">
                 <select 
                   value={taskFilter} 
                   onChange={(e) => setTaskFilter(e.target.value as any)}
                   className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                 >
                   <option value="ALL">All Campaigns</option>
                   <option value="PENDING">Pending Review</option>
                   <option value="ACTIVE">Active</option>
                   <option value="SUSPENDED">Suspended/Rejected</option>
                 </select>
               </div>
            </div>
            <div className="overflow-x-auto">
               <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                 <thead className="bg-gray-50 dark:bg-gray-900/50">
                   <tr>
                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Title</th>
                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Advertiser</th>
                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Progress</th>
                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                     <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Review Actions</th>
                   </tr>
                 </thead>
                 <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {filteredTasks.map(t => (
                       <tr key={t.id} className={t.status === TaskStatus.PENDING_APPROVAL ? 'bg-yellow-50 dark:bg-yellow-900/20' : ''}>
                          <td className="px-6 py-4">
                             <div className="text-sm font-medium text-gray-900 dark:text-white">{t.title}</div>
                             <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-xs">{t.link}</div>
                             <div className="text-xs text-gray-500 dark:text-gray-400">₦{t.pricePerTask} x {t.totalNeeded}</div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{t.advertiserName}</td>
                          <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                             {t.totalCompleted} / {t.totalNeeded}
                          </td>
                          <td className="px-6 py-4">
                             <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                ${t.status === TaskStatus.ACTIVE ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 
                                  t.status === TaskStatus.PENDING_APPROVAL ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                                  'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                                {t.status}
                             </span>
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-medium">
                             <div className="flex justify-end space-x-2">
                                {t.status === TaskStatus.PENDING_APPROVAL && (
                                  <>
                                    <button onClick={() => handleUpdateTaskStatus(t.id, TaskStatus.ACTIVE)} className="text-green-600 hover:text-green-900 bg-green-50 border border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800 px-2 py-1 rounded">Approve</button>
                                    <button onClick={() => handleUpdateTaskStatus(t.id, TaskStatus.REJECTED)} className="text-red-600 hover:text-red-900 bg-red-50 border border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800 px-2 py-1 rounded">Reject</button>
                                  </>
                                )}
                                {t.status === TaskStatus.ACTIVE && (
                                   <button onClick={() => handleUpdateTaskStatus(t.id, TaskStatus.SUSPENDED)} className="text-orange-600 hover:text-orange-900 bg-orange-50 border border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800 px-2 py-1 rounded">Suspend</button>
                                )}
                                {t.status === TaskStatus.SUSPENDED && (
                                   <button onClick={() => handleUpdateTaskStatus(t.id, TaskStatus.ACTIVE)} className="text-green-600 hover:text-green-900 bg-green-50 border border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800 px-2 py-1 rounded">Re-activate</button>
                                )}
                                <button onClick={() => handleDeleteTask(t.id)} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 ml-2">🗑</button>
                             </div>
                          </td>
                       </tr>
                    ))}
                 </tbody>
               </table>
            </div>
        </div>
      )}

      {activeTab === 'submissions' && (
         <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden transition-colors">
             <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">Submission Review</h3>
                <div className="flex space-x-2">
                   <select 
                      value={submissionFilter} 
                      onChange={(e) => setSubmissionFilter(e.target.value as any)}
                      className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                   >
                      <option value="ALL">All Submissions</option>
                      <option value="PENDING">Pending</option>
                      <option value="APPROVED">Approved</option>
                      <option value="REJECTED">Rejected</option>
                   </select>
                </div>
             </div>
             <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-900/50">
                    <tr>
                       <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Task / Worker</th>
                       <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Proof</th>
                       <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                       <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Override</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                     {filteredSubmissions.length === 0 && (
                         <tr><td colSpan={4} className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">No submissions found matching filters.</td></tr>
                     )}
                     {filteredSubmissions.map(sub => (
                        <tr key={sub.id}>
                           <td className="px-6 py-4">
                              <div className="text-sm font-bold text-gray-900 dark:text-white">{sub.taskTitle}</div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">Worker: {sub.userName}</div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">Date: {new Date(sub.createdAt).toLocaleDateString()}</div>
                           </td>
                           <td className="px-6 py-4">
                              <div className="text-sm text-gray-900 dark:text-white truncate max-w-xs" title={sub.proofLink || ''}>
                                 {sub.proofLink ? (
                                     <a href={sub.proofLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Link</a>
                                 ) : 'No Link'}
                              </div>
                              {sub.screenshotUrl && (
                                 <button 
                                   onClick={() => setViewingScreenshot(sub.screenshotUrl!)}
                                   className="mt-2 inline-flex items-center px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 shadow-sm text-xs font-medium rounded text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none transition-colors"
                                 >
                                   <svg className="w-4 h-4 mr-1 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                   View Screenshot
                                 </button>
                              )}
                           </td>
                           <td className="px-6 py-4">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                 ${sub.status === SubmissionStatus.APPROVED ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 
                                   sub.status === SubmissionStatus.REJECTED ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                                   'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'}`}>
                                 {sub.status}
                              </span>
                           </td>
                           <td className="px-6 py-4 text-right text-sm font-medium">
                              <div className="flex justify-end space-x-2">
                                 {sub.status !== SubmissionStatus.APPROVED && (
                                    <button 
                                      onClick={() => handleSubmissionReview(sub.id, SubmissionStatus.APPROVED)}
                                      disabled={processingId === sub.id} 
                                      className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                                    >
                                       {processingId === sub.id ? '...' : 'Approve'}
                                    </button>
                                 )}
                                 {sub.status !== SubmissionStatus.REJECTED && (
                                    <button 
                                      onClick={() => handleSubmissionReview(sub.id, SubmissionStatus.REJECTED)} 
                                      disabled={processingId === sub.id}
                                      className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                                    >
                                       {processingId === sub.id ? '...' : 'Reject'}
                                    </button>
                                 )}
                              </div>
                           </td>
                        </tr>
                     ))}
                  </tbody>
                </table>
             </div>
         </div>
      )}

      {activeTab === 'withdrawals' && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden transition-colors">
           <ul className="divide-y divide-gray-200 dark:divide-gray-700">
             {withdrawals.length === 0 && <li className="p-4 text-center text-gray-500 dark:text-gray-400">No withdrawal requests found.</li>}
             {withdrawals.map((w) => (
               <li key={w.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <div className="flex items-center justify-between">
                     <div>
                        <div className="text-sm font-bold text-gray-900 dark:text-white">{w.userName}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Bank: {w.bankDetails}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-500">{new Date(w.createdAt).toLocaleString()}</div>
                     </div>
                     <div className="flex flex-col items-end">
                        <div className="text-lg font-bold text-gray-800 dark:text-white mb-2">₦{w.amount.toLocaleString()}</div>
                        {w.status === 'PENDING' ? (
                          <div className="flex space-x-2">
                             <button onClick={() => handleProcessWithdrawal(w.id, 'APPROVED')} className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 shadow-sm">Approve</button>
                             <button onClick={() => handleProcessWithdrawal(w.id, 'REJECTED')} className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 shadow-sm">Reject</button>
                          </div>
                        ) : (
                          <span className={`px-2 py-1 text-xs rounded font-bold ${w.status === 'APPROVED' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>{w.status}</span>
                        )}
                     </div>
                  </div>
               </li>
             ))}
           </ul>
        </div>
      )}

      {activeTab === 'settings' && settings && (
         <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 transition-colors">
            <form onSubmit={handleSettingsSave} className="space-y-8">
               {/* General Settings */}
               <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">General Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Referral Bonus (₦)</label>
                        <input type="number" value={settings.referralBonus} onChange={e => setSettings({...settings, referralBonus: parseFloat(e.target.value)})} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500" />
                     </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Min Withdrawal (₦)</label>
                        <input type="number" value={settings.withdrawalMinimum} onChange={e => setSettings({...settings, withdrawalMinimum: parseFloat(e.target.value)})} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500" />
                     </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Min Deposit (₦)</label>
                        <input type="number" value={settings.depositMinimum} onChange={e => setSettings({...settings, depositMinimum: parseFloat(e.target.value)})} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500" />
                     </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Min Task Price (Advertiser) (₦)</label>
                        <input type="number" value={settings.minTaskPrice} onChange={e => setSettings({...settings, minTaskPrice: parseFloat(e.target.value)})} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500" />
                     </div>
                  </div>
               </div>

               <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Plan Configuration</h3>
                  
                  {[UserPlan.STARTER, UserPlan.EXPERT, UserPlan.MASTER].map((plan) => (
                     <div key={plan} className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded bg-gray-50 dark:bg-gray-900/50">
                        <h4 className="font-bold text-gray-800 dark:text-white mb-3">{settings.plans[plan].name} Plan</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                           <div>
                              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Upgrade Price (₦)</label>
                              <input 
                                 type="number" 
                                 value={settings.plans[plan].price} 
                                 onChange={(e) => handlePlanChange(plan, 'price', parseFloat(e.target.value))}
                                 className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-1 px-2" 
                              />
                           </div>
                           <div>
                              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Daily Task Limit</label>
                              <input 
                                 type="number" 
                                 value={settings.plans[plan].dailyLimit} 
                                 onChange={(e) => handlePlanChange(plan, 'dailyLimit', parseInt(e.target.value))}
                                 className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-1 px-2" 
                                 placeholder="-1 for unlimited"
                              />
                              <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1">-1 = Unlimited</p>
                           </div>
                           <div>
                              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Earning Multiplier (x)</label>
                              <input 
                                 type="number" 
                                 step="0.1"
                                 value={settings.plans[plan].earningsMultiplier} 
                                 onChange={(e) => handlePlanChange(plan, 'earningsMultiplier', parseFloat(e.target.value))}
                                 className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-1 px-2" 
                              />
                           </div>
                        </div>
                     </div>
                  ))}
               </div>

               <div className="flex justify-end">
                  <button type="submit" disabled={loading} className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none">
                     {loading ? 'Saving...' : 'Save All Settings'}
                  </button>
               </div>
            </form>
         </div>
      )}
    </div>
  );
};