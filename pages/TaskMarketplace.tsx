import React, { useEffect, useState } from 'react';
import { Task, User, AdvertiserStats, SystemSettings, UserPlan, TaskStatus } from '../types';
import { MockAPI } from '../services/mockBackend';
import { GeminiService } from '../services/geminiService';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

interface TaskMarketplaceProps {
  user: User;
}

type SortOption = 'newest' | 'oldest' | 'price_high' | 'price_low' | 'time_short' | 'time_long';

export const TaskMarketplace: React.FC<TaskMarketplaceProps> = ({ user }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [advertiserStats, setAdvertiserStats] = useState<AdvertiserStats | null>(null);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  
  // Submission State
  const [proofText, setProofText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [aiVerificationMsg, setAiVerificationMsg] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    const load = async () => {
      const allTasks = await MockAPI.getTasks();
      const sysSettings = await MockAPI.getSystemSettings();
      setSettings(sysSettings);

      // Filter tasks that are active and not yet done by user
      const mySubmissions = await MockAPI.getSubmissions(user.id);
      const doneTaskIds = mySubmissions.map(s => s.taskId);
      
      // Only show active tasks
      setTasks(allTasks.filter(t => !doneTaskIds.includes(t.id) && t.status === TaskStatus.ACTIVE));
      setLoading(false);
    };
    load();
  }, [user.id]);

  useEffect(() => {
    if (selectedTask) {
      setAdvertiserStats(null);
      MockAPI.getAdvertiserStats(selectedTask.advertiserId).then(setAdvertiserStats);
      setProofText('');
      setSelectedFile(null);
      setAiVerificationMsg('');
    }
  }, [selectedTask]);

  const handleProofCheck = async () => {
    if (!selectedTask || !proofText) return;
    setAiVerificationMsg("Checking relevance...");
    const result = await GeminiService.verifyProofRelevance(selectedTask.instructions, proofText);
    setAiVerificationMsg(result);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    setSubmitting(true);
    
    try {
      // Simulate file upload
      const screenshotUrl = selectedFile ? `https://fake-storage.com/${selectedFile.name}` : undefined;
      
      await MockAPI.submitTask(selectedTask.id, proofText, screenshotUrl);
      
      // Show Success Animation
      setShowSuccess(true);
      
      // Delay updating list to let animation play
      setTimeout(() => {
        setTasks(tasks.filter(t => t.id !== selectedTask.id));
        setSelectedTask(null);
        setShowSuccess(false);
      }, 2000);

    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const getSortedTasks = () => {
    return [...tasks].sort((a, b) => {
      switch (sortBy) {
        case 'price_high':
          return b.pricePerTask - a.pricePerTask;
        case 'price_low':
          return a.pricePerTask - b.pricePerTask;
        case 'time_short':
           return (parseInt(a.estimatedTime || '0') || 0) - (parseInt(b.estimatedTime || '0') || 0);
        case 'time_long':
           return (parseInt(b.estimatedTime || '0') || 0) - (parseInt(a.estimatedTime || '0') || 0);
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  };

  const sortedTasks = getSortedTasks();
  
  // Multiplier logic
  const multiplier = settings?.plans[user.plan]?.earningsMultiplier || 1;
  const dailyLimit = settings?.plans[user.plan]?.dailyLimit || 5;
  const limitReached = dailyLimit !== -1 && user.tasksDoneToday >= dailyLimit;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] relative">
       {/* Success Overlay */}
       <AnimatePresence>
         {showSuccess && (
           <motion.div 
             initial={{ opacity: 0 }} 
             animate={{ opacity: 1 }} 
             exit={{ opacity: 0 }}
             className="absolute inset-0 z-50 flex items-center justify-center bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm rounded-xl"
           >
             <motion.div 
               initial={{ scale: 0.5, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               exit={{ scale: 0.5, opacity: 0 }}
               className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-2xl text-center max-w-sm mx-4"
             >
               <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/50 rounded-full flex items-center justify-center mb-4">
                 <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                 </svg>
               </div>
               <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Task Submitted!</h3>
               <p className="text-gray-500 dark:text-gray-400">Great job! Your submission is pending approval.</p>
             </motion.div>
           </motion.div>
         )}
       </AnimatePresence>

       {limitReached && (
         <motion.div 
           initial={{ opacity: 0, height: 0 }} 
           animate={{ opacity: 1, height: 'auto' }}
           className="bg-yellow-50 dark:bg-yellow-900/30 border-l-4 border-yellow-400 p-4 mb-4"
         >
           <div className="flex justify-between items-center">
             <div className="flex">
               <div className="ml-3">
                 <p className="text-sm text-yellow-700 dark:text-yellow-200">
                   You have reached your daily task limit ({dailyLimit}/{dailyLimit}).
                 </p>
               </div>
             </div>
             {user.plan !== UserPlan.MASTER && (
               <Link to="/dashboard" className="text-sm font-bold text-yellow-700 dark:text-yellow-300 underline hover:text-yellow-800 dark:hover:text-yellow-200">
                  Upgrade Plan to increase limit
               </Link>
             )}
           </div>
         </motion.div>
       )}

       <div className="flex flex-col lg:flex-row gap-6 h-full pb-4">
          {/* Task List */}
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Available Tasks</h2>
              <div className="flex items-center space-x-2">
                <label htmlFor="sort" className="text-sm text-gray-600 dark:text-gray-400 font-medium">Sort by:</label>
                <select
                  id="sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="block w-full pl-3 pr-8 py-1 text-sm border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md border"
                >
                  <option value="newest">Newest First</option>
                  <option value="price_high">Highest Price</option>
                  <option value="price_low">Lowest Price</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-10">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
              </div>
            ) : sortedTasks.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 p-6 rounded shadow text-center text-gray-500 dark:text-gray-400">
                No tasks available right now. Check back later!
              </div>
            ) : (
              <motion.div layout className="grid gap-4">
                <AnimatePresence mode="popLayout">
                  {sortedTasks.map(task => {
                    const progress = (task.totalCompleted / task.totalNeeded) * 100;
                    const isFull = task.totalCompleted >= task.totalNeeded;
                    const effectivePrice = Math.floor(task.pricePerTask * multiplier);

                    return (
                      <motion.div 
                        key={task.id}
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        whileHover={{ scale: 1.01 }}
                        onClick={() => !isFull && !limitReached && setSelectedTask(task)}
                        className={`relative bg-white dark:bg-gray-800 p-4 rounded-lg shadow cursor-pointer border-2 transition-all 
                          ${selectedTask?.id === task.id ? 'border-blue-500 ring-1 ring-blue-500 dark:border-blue-400 dark:ring-blue-400' : 'border-transparent hover:border-blue-200 dark:hover:border-gray-600'}
                          ${(isFull || limitReached) ? 'opacity-60 cursor-not-allowed grayscale' : ''}
                        `}
                      >
                        {(isFull || limitReached) && (
                          <div className="absolute inset-0 flex items-center justify-center bg-white/50 dark:bg-gray-900/50 z-10 rounded-lg">
                            {isFull ? (
                               <span className="bg-red-600 text-white px-3 py-1 rounded font-bold text-sm shadow">QUOTA REACHED</span>
                            ) : (
                               <span className="bg-gray-600 text-white px-3 py-1 rounded font-bold text-sm shadow">DAILY LIMIT REACHED</span>
                            )}
                          </div>
                        )}
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-gray-900 dark:text-white">{task.title}</h3>
                            <div className="flex space-x-2 mt-1">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                {task.platform}
                              </span>
                              {task.estimatedTime && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
                                  ⏱ {task.estimatedTime}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">₦{effectivePrice}</div>
                            {multiplier > 1 && <div className="text-[10px] text-emerald-500 dark:text-emerald-300 font-medium">Includes {multiplier}x Boost</div>}
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              {task.totalCompleted}/{task.totalNeeded} Done
                            </div>
                          </div>
                        </div>
                        {/* Progress Bar */}
                        <div className="mt-3 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.5 }}
                            className="bg-blue-600 dark:bg-blue-500 h-1.5 rounded-full" 
                          />
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            )}
          </div>

          {/* Task Detail / Submission Panel */}
          <div className="w-full lg:w-1/3 bg-white dark:bg-gray-800 rounded-xl shadow-lg flex flex-col sticky top-4 h-fit border border-gray-100 dark:border-gray-700 transition-colors overflow-hidden">
            <AnimatePresence mode="wait">
            {selectedTask ? (
              <motion.div 
                key="details"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="p-6"
              >
                <button 
                  onClick={() => setSelectedTask(null)}
                  className="lg:hidden mb-4 text-sm text-blue-600 dark:text-blue-400"
                >
                  &larr; Back to list
                </button>

                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{selectedTask.title}</h2>
                
                <div className="mb-6 bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                  <div className="text-sm text-gray-600 dark:text-gray-300 mb-1">Advertiser Info</div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-800 dark:text-white">{selectedTask.advertiserName}</span>
                    <div className="flex items-center space-x-3 text-xs">
                      {advertiserStats ? (
                        <>
                          <span className="flex items-center bg-yellow-100 dark:bg-yellow-900 px-2 py-0.5 rounded text-yellow-800 dark:text-yellow-200">
                              ★ {advertiserStats.rating}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400">{advertiserStats.totalCampaigns} Posts</span>
                        </>
                      ) : (
                        <span className="text-gray-400">Loading stats...</span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-md mb-6 border border-blue-100 dark:border-blue-800">
                  <h4 className="text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wide mb-2">Instructions</h4>
                  <p className="text-sm text-gray-700 dark:text-gray-200 whitespace-pre-line">{selectedTask.instructions}</p>
                  {selectedTask.estimatedTime && (
                    <div className="mt-2 text-xs text-blue-600 dark:text-blue-400">
                      Estimated time: <span className="font-semibold">{selectedTask.estimatedTime}</span>
                    </div>
                  )}
                  <a 
                    href={selectedTask.link} 
                    target="_blank" 
                    rel="noreferrer"
                    className="mt-3 block text-center w-full py-2 bg-white dark:bg-gray-700 border border-blue-300 dark:border-blue-600 rounded text-blue-600 dark:text-blue-300 font-medium hover:bg-blue-50 dark:hover:bg-gray-600 transition-colors"
                  >
                    Perform Task &rarr;
                  </a>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Proof Type</label>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">Provide URL or Upload Screenshot as requested.</div>
                    
                    <input 
                      type="text"
                      placeholder="Paste Link (e.g., shared post url)"
                      className="block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500 sm:text-sm mb-3"
                      value={proofText}
                      onChange={(e) => setProofText(e.target.value)}
                    />

                    <div className="relative border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <div className="space-y-1">
                        <svg className="mx-auto h-8 w-8 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                            <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <div className="text-sm text-gray-600 dark:text-gray-300">
                            {selectedFile ? <span className="text-blue-600 dark:text-blue-400 font-medium">{selectedFile.name}</span> : <span>Upload Screenshot</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-2 flex justify-between items-center">
                    {proofText && (
                      <button type="button" onClick={handleProofCheck} className="text-xs text-purple-600 dark:text-purple-400 underline hover:text-purple-800 dark:hover:text-purple-300">
                        AI Verify Text Proof
                      </button>
                    )}
                    {aiVerificationMsg && <span className="text-xs text-gray-500 dark:text-gray-400 italic text-right">{aiVerificationMsg}</span>}
                  </div>

                  <div className="pt-2">
                    <button 
                      type="submit" 
                      disabled={submitting || (!proofText && !selectedFile)}
                      className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {submitting ? 'Submitting...' : 'Submit Task for Approval'}
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-10 text-center text-gray-400 dark:text-gray-500 flex flex-col items-center justify-center h-full"
              >
                <svg className="w-12 h-12 mb-4 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
                <p>Select a task from the list to view details and start earning.</p>
              </motion.div>
            )}
            </AnimatePresence>
          </div>
       </div>
    </div>
  );
};