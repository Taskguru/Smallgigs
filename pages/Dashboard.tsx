import React, { useEffect, useState } from 'react';
import { User, UserRole, Submission, UserPlan, SystemSettings } from '../types';
import { Link } from 'react-router-dom';
import { MockAPI } from '../services/mockBackend';
import { motion } from 'framer-motion';

interface DashboardProps {
  user: User;
}

export const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [stats, setStats] = useState({
    pendingTasks: 0,
    completedTasks: 0,
    totalEarnings: 0
  });
  const [recentActivity, setRecentActivity] = useState<Submission[]>([]);
  const [weeklyEarnings, setWeeklyEarnings] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [upgrading, setUpgrading] = useState<UserPlan | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const submissions = await MockAPI.getSubmissions(
         user.role === UserRole.USER ? user.id : undefined,
         user.role === UserRole.ADVERTISER ? user.id : undefined
      );
      
      setRecentActivity(submissions.slice(0, 5));
      
      const approved = submissions.filter(s => s.status === 'APPROVED');
      setStats({
        pendingTasks: submissions.filter(s => s.status === 'PENDING').length,
        completedTasks: approved.length,
        totalEarnings: approved.reduce((acc, curr) => acc + curr.earnings, 0)
      });

      const mockWeekly = [1200, 950, 400, 2100, 1500, 800, user.balance > 0 ? 500 : 0];
      setWeeklyEarnings(mockWeekly);

      const sysSettings = await MockAPI.getSystemSettings();
      setSettings(sysSettings);
    };
    fetchData();
  }, [user]);

  const maxEarning = Math.max(...weeklyEarnings, 1);

  const handleUpgrade = async (plan: UserPlan) => {
     if (!confirm(`Upgrade to ${plan} plan?`)) return;
     setUpgrading(plan);
     try {
        await MockAPI.upgradeUserPlan(plan);
        window.location.reload(); // Refresh to show new status
     } catch(e: any) {
        alert(e.message);
     } finally {
        setUpgrading(null);
     }
  };

  const currentPlanConfig = settings?.plans[user.plan];
  const dailyLimitText = currentPlanConfig?.dailyLimit === -1 ? 'Unlimited' : currentPlanConfig?.dailyLimit;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Welcome Header */}
      <motion.div variants={itemVariants} className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 flex flex-col md:flex-row items-center justify-between transition-colors">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Welcome back, {user.fullName}!</h1>
          <div className="flex items-center space-x-2 mt-1">
             <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium 
               ${user.plan === UserPlan.STARTER ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300' : 
                 user.plan === UserPlan.EXPERT ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 
                 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'}`}>
                {settings?.plans[user.plan].name || user.plan} Plan
             </span>
             {user.role === UserRole.USER && (
               <span className="text-sm text-gray-500 dark:text-gray-400">
                  Daily Tasks: <span className="font-bold text-gray-700 dark:text-gray-200">{user.tasksDoneToday}/{dailyLimitText}</span>
               </span>
             )}
          </div>
        </div>
        <div className="mt-4 md:mt-0 flex items-center space-x-3">
          {user.role === UserRole.USER && (
            <Link to="/tasks" className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
              Find Tasks
            </Link>
          )}
           {user.role === UserRole.ADVERTISER && (
            <Link to="/manage-tasks" className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700">
              Create New Campaign
            </Link>
          )}
          <Link to="/wallet" className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
             View Wallet
          </Link>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={containerVariants} className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <motion.div variants={itemVariants} whileHover={{ y: -5 }} className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg transition-all">
          <div className="p-5">
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Wallet Balance</dt>
            <dd className="mt-1 text-3xl font-semibold text-gray-900 dark:text-white">₦{user.balance.toLocaleString()}</dd>
          </div>
        </motion.div>
        <motion.div variants={itemVariants} whileHover={{ y: -5 }} className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg transition-all">
          <div className="p-5">
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
               {user.role === UserRole.ADVERTISER ? 'Active Campaigns' : 'Completed Tasks'}
            </dt>
            <dd className="mt-1 text-3xl font-semibold text-gray-900 dark:text-white">
               {user.role === UserRole.ADVERTISER ? '2' : stats.completedTasks}
            </dd>
          </div>
        </motion.div>
        <motion.div variants={itemVariants} whileHover={{ y: -5 }} className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg transition-all">
          <div className="p-5">
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Pending Reviews</dt>
            <dd className="mt-1 text-3xl font-semibold text-gray-900 dark:text-white">{stats.pendingTasks}</dd>
          </div>
        </motion.div>
      </motion.div>

      {/* Membership Upgrade Section */}
      {user.role === UserRole.USER && settings && user.plan !== UserPlan.MASTER && (
        <motion.div variants={itemVariants} className="bg-gradient-to-r from-indigo-600 to-purple-700 rounded-xl shadow-lg text-white overflow-hidden">
           <div className="px-6 py-8 sm:px-10 sm:py-10">
              <div className="sm:flex sm:justify-between sm:items-center">
                 <div>
                    <h3 className="text-2xl font-extrabold">Upgrade Membership</h3>
                    <p className="mt-2 text-indigo-200 max-w-xl">
                       Unlock higher earnings per task and increase your daily limits.
                    </p>
                 </div>
              </div>
              <div className="mt-8 grid gap-6 lg:grid-cols-3">
                 {/* Starter Info */}
                 <div className="bg-white/10 rounded-lg p-6 border border-white/10">
                    <h4 className="font-bold text-lg">Starter (Current)</h4>
                    <div className="text-2xl font-bold mt-2">Free</div>
                    <ul className="mt-4 space-y-2 text-sm text-indigo-100">
                       <li>• {settings.plans[UserPlan.STARTER].dailyLimit} Tasks Daily</li>
                       <li>• Standard Pay</li>
                    </ul>
                 </div>

                 {/* Expert Plan */}
                 <motion.div whileHover={{ scale: 1.03 }} className={`bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg p-6 shadow-xl ${user.plan === UserPlan.EXPERT ? 'ring-4 ring-yellow-400' : ''}`}>
                    <div className="flex justify-between items-center">
                       <h4 className="font-bold text-lg text-indigo-700 dark:text-indigo-400">Expert</h4>
                       {user.plan === UserPlan.EXPERT && <span className="bg-indigo-100 text-indigo-800 text-xs font-bold px-2 py-1 rounded">ACTIVE</span>}
                    </div>
                    <div className="text-3xl font-bold mt-2">₦{settings.plans[UserPlan.EXPERT].price.toLocaleString()}</div>
                    <ul className="mt-4 space-y-2 text-sm dark:text-gray-300">
                       <li className="flex items-center"><span className="text-green-500 mr-2">✓</span> {settings.plans[UserPlan.EXPERT].dailyLimit} Tasks Daily</li>
                       <li className="flex items-center"><span className="text-green-500 mr-2">✓</span> {settings.plans[UserPlan.EXPERT].earningsMultiplier}x Earning Multiplier</li>
                    </ul>
                    {user.plan === UserPlan.STARTER && (
                       <button onClick={() => handleUpgrade(UserPlan.EXPERT)} disabled={!!upgrading} className="mt-6 w-full block bg-indigo-600 text-white text-center py-2 rounded font-bold hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                          {upgrading === UserPlan.EXPERT ? 'Processing...' : 'Upgrade Now'}
                       </button>
                    )}
                 </motion.div>

                 {/* Master Plan */}
                 <motion.div whileHover={{ scale: 1.03 }} className="bg-white/10 rounded-lg p-6 border border-white/10 relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1">BEST VALUE</div>
                    <h4 className="font-bold text-lg">Master</h4>
                    <div className="text-3xl font-bold mt-2">₦{settings.plans[UserPlan.MASTER].price.toLocaleString()}</div>
                    <ul className="mt-4 space-y-2 text-sm text-indigo-100">
                       <li>• {settings.plans[UserPlan.MASTER].dailyLimit === -1 ? 'Unlimited' : settings.plans[UserPlan.MASTER].dailyLimit} Tasks Daily</li>
                       <li>• {settings.plans[UserPlan.MASTER].earningsMultiplier}x Earning Multiplier</li>
                    </ul>
                    <button onClick={() => handleUpgrade(UserPlan.MASTER)} disabled={!!upgrading} className="mt-6 w-full block bg-white text-indigo-700 text-center py-2 rounded font-bold hover:bg-gray-100 disabled:opacity-50 transition-colors">
                        {upgrading === UserPlan.MASTER ? 'Processing...' : 'Upgrade Now'}
                    </button>
                 </motion.div>
              </div>
           </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Earnings Chart (Visual Only) */}
          <motion.div variants={itemVariants} className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 transition-colors relative">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Weekly Earnings</h3>
              {hoveredDay !== null && (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-sm text-gray-500 dark:text-gray-400"
                >
                  <span className="font-bold text-blue-600 dark:text-blue-400">{days[hoveredDay]}</span>: ₦{weeklyEarnings[hoveredDay].toLocaleString()}
                </motion.div>
              )}
            </div>
            <div className="flex items-end justify-between h-48 space-x-2 pt-4">
               {weeklyEarnings.map((amount, idx) => (
                  <div 
                    key={idx} 
                    className="flex flex-col items-center flex-1 relative h-full justify-end"
                    onMouseEnter={() => setHoveredDay(idx)}
                    onMouseLeave={() => setHoveredDay(null)}
                  >
                      {/* Tooltip */}
                      <div className={`absolute bottom-[calc(100%+8px)] bg-gray-900 dark:bg-gray-700 text-white text-xs py-1 px-2 rounded whitespace-nowrap z-10 shadow-lg transition-all duration-200 transform pointer-events-none
                        ${hoveredDay === idx ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'}`}>
                        ₦{amount.toLocaleString()}
                        <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900 dark:border-t-gray-700"></div>
                      </div>
                      
                      <motion.div 
                        initial={{ height: 0 }}
                        animate={{ 
                          height: `${Math.max((amount / maxEarning) * 100, 2)}%`,
                          opacity: hoveredDay === null || hoveredDay === idx ? 1 : 0.6
                        }}
                        transition={{ duration: 0.8, delay: idx * 0.1, ease: "easeOut" }}
                        className={`w-full rounded-t cursor-pointer transition-colors duration-300 
                          ${hoveredDay === idx ? 'bg-blue-600 dark:bg-blue-400 shadow-lg shadow-blue-500/30' : 'bg-blue-500 dark:bg-blue-600'}`}
                      ></motion.div>
                      <span className={`text-xs mt-2 font-medium transition-colors duration-200 ${hoveredDay === idx ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-gray-500 dark:text-gray-400'}`}>
                        {['M','T','W','T','F','S','S'][idx]}
                      </span>
                  </div>
               ))}
            </div>
          </motion.div>

          {/* Recent Activity */}
          <motion.div variants={itemVariants} className="bg-white dark:bg-gray-800 shadow rounded-lg flex flex-col transition-colors">
            <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Recent Activity</h3>
            </div>
            <ul className="divide-y divide-gray-200 dark:divide-gray-700 overflow-y-auto flex-1 max-h-[250px]">
              {recentActivity.length === 0 ? (
                <li className="px-4 py-4 text-center text-gray-500 dark:text-gray-400 text-sm">No recent activity found.</li>
              ) : (
                recentActivity.map((item, idx) => (
                  <motion.li 
                    key={item.id} 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    whileHover={{ backgroundColor: 'rgba(0,0,0,0.02)' }}
                    className="px-4 py-4 sm:px-6 transition-colors dark:hover:bg-gray-700/50"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-blue-600 dark:text-blue-400 truncate">{item.taskTitle}</p>
                      <div className="ml-2 flex-shrink-0 flex">
                        <p className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                          ${item.status === 'APPROVED' ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' : 
                            item.status === 'REJECTED' ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300' : 
                            'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300'}`}>
                          {item.status}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 sm:flex sm:justify-between">
                      <div className="sm:flex">
                        <p className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          {user.role === UserRole.ADVERTISER ? `User: ${item.userName}` : `Earned: ₦${item.earnings}`}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-gray-400 sm:mt-0">
                        <p>{new Date(item.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </motion.li>
                ))
              )}
            </ul>
          </motion.div>
      </div>
    </motion.div>
  );
};