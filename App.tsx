import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Auth } from './pages/Auth';
import { Dashboard } from './pages/Dashboard';
import { TaskMarketplace } from './pages/TaskMarketplace';
import { TaskManager } from './pages/TaskManager';
import { Wallet } from './pages/Wallet';
import { AdminPanel } from './pages/Admin';
import { Profile } from './pages/Profile';
import { MockAPI } from './services/mockBackend';
import { User, UserRole } from './types';

const Landing = () => (
  <div className="relative bg-white dark:bg-gray-900 overflow-hidden transition-colors">
    {/* Hero Section */}
    <div className="relative bg-white dark:bg-gray-900 overflow-hidden">
       <div className="max-w-7xl mx-auto">
        <div className="relative z-10 pb-8 bg-white dark:bg-gray-900 sm:pb-16 md:pb-20 lg:max-w-2xl lg:w-full lg:pb-28 xl:pb-32">
          <main className="mt-10 mx-auto max-w-7xl px-4 sm:mt-12 sm:px-6 md:mt-16 lg:mt-20 lg:px-8 xl:mt-28">
            <div className="sm:text-center lg:text-left">
              <h1 className="text-4xl tracking-tight font-extrabold text-gray-900 dark:text-white sm:text-5xl md:text-6xl">
                <span className="block xl:inline">Earn Daily Income with</span>{' '}
                <span className="block text-blue-600 dark:text-blue-400 xl:inline">Micro Tasks</span>
              </h1>
              <p className="mt-3 text-base text-gray-500 dark:text-gray-400 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0">
                MicroGigs connects brands with real people. Perform simple social media tasks like Following, Liking, and Subscribing to earn instant cash.
              </p>
              <div className="mt-5 sm:mt-8 sm:flex sm:justify-center lg:justify-start space-x-4">
                <div className="rounded-md shadow">
                  <a href="/#/auth" className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 md:py-4 md:text-lg md:px-10 transition-colors">
                    Start Earning
                  </a>
                </div>
                <div className="rounded-md shadow">
                  <a href="/#/auth" className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-blue-600 bg-blue-50 hover:bg-blue-100 dark:bg-gray-800 dark:text-blue-400 dark:hover:bg-gray-700 md:py-4 md:text-lg md:px-10 transition-colors">
                    Post a Task
                  </a>
                </div>
              </div>
              
              {/* Stats */}
              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-gray-100 dark:border-gray-800 pt-6">
                <div>
                   <div className="text-2xl font-bold text-gray-900 dark:text-white">5,000+</div>
                   <div className="text-sm text-gray-500 dark:text-gray-400">Active Earners</div>
                </div>
                <div>
                   <div className="text-2xl font-bold text-gray-900 dark:text-white">12,000+</div>
                   <div className="text-sm text-gray-500 dark:text-gray-400">Tasks Done</div>
                </div>
                <div>
                   <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">₦2.5M+</div>
                   <div className="text-sm text-gray-500 dark:text-gray-400">Paid Out</div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
      {/* Decorative Image/Shape Area */}
      <div className="lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2 bg-blue-50 dark:bg-gray-800 transition-colors">
         <div className="h-56 w-full sm:h-72 md:h-96 lg:w-full lg:h-full flex items-center justify-center">
             <div className="p-8 opacity-10 grid grid-cols-3 gap-4">
                 {[...Array(9)].map((_,i) => <div key={i} className="w-20 h-20 bg-blue-400 rounded-full"></div>)}
             </div>
         </div>
      </div>
    </div>

    {/* How it Works Section */}
    <div className="py-16 bg-white dark:bg-gray-900 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-base text-blue-600 dark:text-blue-400 font-semibold tracking-wide uppercase">Process</h2>
          <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
            How MicroGigs Works
          </p>
          <p className="mt-4 max-w-2xl text-xl text-gray-500 dark:text-gray-400 mx-auto">
            Start earning in three simple steps. No technical skills required.
          </p>
        </div>

        <div className="mt-12">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
             <div className="pt-6">
               <div className="flow-root bg-gray-50 dark:bg-gray-800 rounded-lg px-6 pb-8 transition-colors">
                 <div className="-mt-6">
                   <div className="inline-flex items-center justify-center p-3 bg-blue-500 rounded-md shadow-lg">
                     <span className="text-white text-xl font-bold">1</span>
                   </div>
                   <h3 className="mt-8 text-lg font-medium text-gray-900 dark:text-white tracking-tight">Register Account</h3>
                   <p className="mt-5 text-base text-gray-500 dark:text-gray-400">
                     Sign up for free using your email or phone number. Verify your identity to prevent fraud.
                   </p>
                 </div>
               </div>
             </div>

             <div className="pt-6">
               <div className="flow-root bg-gray-50 dark:bg-gray-800 rounded-lg px-6 pb-8 transition-colors">
                 <div className="-mt-6">
                   <div className="inline-flex items-center justify-center p-3 bg-blue-500 rounded-md shadow-lg">
                     <span className="text-white text-xl font-bold">2</span>
                   </div>
                   <h3 className="mt-8 text-lg font-medium text-gray-900 dark:text-white tracking-tight">Complete Tasks</h3>
                   <p className="mt-5 text-base text-gray-500 dark:text-gray-400">
                     Browse available tasks. Like posts, follow accounts, or join groups. Submit proof (screenshot) to verify.
                   </p>
                 </div>
               </div>
             </div>

             <div className="pt-6">
               <div className="flow-root bg-gray-50 dark:bg-gray-800 rounded-lg px-6 pb-8 transition-colors">
                 <div className="-mt-6">
                   <div className="inline-flex items-center justify-center p-3 bg-blue-500 rounded-md shadow-lg">
                     <span className="text-white text-xl font-bold">3</span>
                   </div>
                   <h3 className="mt-8 text-lg font-medium text-gray-900 dark:text-white tracking-tight">Get Paid</h3>
                   <p className="mt-5 text-base text-gray-500 dark:text-gray-400">
                     Earnings are added to your wallet immediately after approval. Withdraw directly to your local bank account.
                   </p>
                 </div>
               </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

interface ProtectedRouteProps {
  user: User | null;
  roles?: UserRole[];
}

const ProtectedRoute = ({ children, user, roles }: React.PropsWithChildren<ProtectedRouteProps>) => {
  if (!user) return <Navigate to="/auth" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = MockAPI.getCurrentUser();
    setUser(u);
    setLoading(false);
  }, []);

  const refreshUser = () => {
    const u = MockAPI.getCurrentUser();
    setUser(u);
  };

  if (loading) return <div className="flex h-screen items-center justify-center bg-white dark:bg-gray-900">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
  </div>;

  return (
    <Router>
      <Layout user={user} setUser={setUser}>
        <Routes>
          <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Landing />} />
          <Route path="/auth" element={user ? <Navigate to="/dashboard" /> : <Auth setUser={setUser} />} />
          
          <Route path="/dashboard" element={
            <ProtectedRoute user={user}>
              <Dashboard user={user!} />
            </ProtectedRoute>
          } />

          <Route path="/tasks" element={
            <ProtectedRoute user={user} roles={[UserRole.USER]}>
              <TaskMarketplace user={user!} />
            </ProtectedRoute>
          } />

          <Route path="/manage-tasks" element={
            <ProtectedRoute user={user} roles={[UserRole.ADVERTISER]}>
              <TaskManager user={user!} />
            </ProtectedRoute>
          } />

          <Route path="/wallet" element={
            <ProtectedRoute user={user}>
              <Wallet user={user!} refreshUser={refreshUser} />
            </ProtectedRoute>
          } />

          <Route path="/admin" element={
            <ProtectedRoute user={user} roles={[UserRole.ADMIN]}>
              <AdminPanel />
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute user={user}>
              <Profile user={user!} setUser={setUser} />
            </ProtectedRoute>
          } />
        </Routes>
      </Layout>
    </Router>
  );
}