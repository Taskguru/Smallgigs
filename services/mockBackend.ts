import { User, Task, Submission, Transaction, UserRole, UserPlan, TaskStatus, SubmissionStatus, TransactionType, AdvertiserStats, WithdrawalRequest, SystemSettings } from '../types';

// --- Mock Data Initialization ---
const STORAGE_KEYS = {
  USERS: 'microgigs_users',
  TASKS: 'microgigs_tasks',
  SUBMISSIONS: 'microgigs_submissions',
  TRANSACTIONS: 'microgigs_transactions',
  WITHDRAWALS: 'microgigs_withdrawals',
  SESSION: 'microgigs_session',
  SETTINGS: 'microgigs_settings'
};

const generateId = () => Math.random().toString(36).substr(2, 9);
const generateReferralCode = (name: string) => name.substring(0, 3).toUpperCase() + Math.floor(Math.random() * 1000).toString();
const getTodayStr = () => new Date().toISOString().split('T')[0];

const defaultSettings: SystemSettings = {
  referralBonus: 200,
  withdrawalMinimum: 1000,
  depositMinimum: 500,
  minTaskPrice: 10,
  plans: {
    [UserPlan.STARTER]: {
      name: 'Starter',
      price: 0,
      dailyLimit: 5,
      earningsMultiplier: 1.0
    },
    [UserPlan.EXPERT]: {
      name: 'Expert',
      price: 5000,
      dailyLimit: 20,
      earningsMultiplier: 1.2
    },
    [UserPlan.MASTER]: {
      name: 'Master',
      price: 10000,
      dailyLimit: 1000, // Effectively unlimited
      earningsMultiplier: 1.5
    }
  }
};

// Seed Data
const seedUsers: User[] = [
  {
    id: 'admin1',
    fullName: 'Super Admin',
    email: 'admin@microgigs.com',
    role: UserRole.ADMIN,
    plan: UserPlan.MASTER,
    balance: 0,
    createdAt: new Date().toISOString(),
    isSuspended: false,
    referralCode: 'ADM001',
    tasksDoneToday: 0,
    lastActiveDate: getTodayStr()
  },
  {
    id: 'adv1',
    fullName: 'Tech Corp Inc.',
    email: 'ads@tech.com',
    role: UserRole.ADVERTISER,
    plan: UserPlan.STARTER,
    balance: 50000,
    createdAt: new Date().toISOString(),
    isSuspended: false,
    referralCode: 'TEC100',
    tasksDoneToday: 0,
    lastActiveDate: getTodayStr()
  },
  {
    id: 'user1',
    fullName: 'John Doe',
    email: 'john@gmail.com',
    role: UserRole.USER,
    plan: UserPlan.STARTER,
    balance: 2500,
    createdAt: new Date().toISOString(),
    isSuspended: false,
    referralCode: 'JOH202',
    tasksDoneToday: 2,
    lastActiveDate: getTodayStr()
  }
];

const seedTasks: Task[] = [
  {
    id: 'task1',
    advertiserId: 'adv1',
    advertiserName: 'Tech Corp Inc.',
    title: 'Follow us on Twitter',
    platform: 'Twitter',
    link: 'https://twitter.com/techcorp',
    instructions: 'Follow the account and like the pinned tweet.',
    pricePerTask: 30,
    totalNeeded: 100,
    totalCompleted: 45,
    estimatedTime: '2 mins',
    status: TaskStatus.ACTIVE,
    createdAt: new Date().toISOString()
  },
  {
    id: 'task2',
    advertiserId: 'adv1',
    advertiserName: 'Tech Corp Inc.',
    title: 'Join Telegram Channel',
    platform: 'Other',
    link: 'https://t.me/techcorp_channel',
    instructions: 'Join and say hello.',
    pricePerTask: 50,
    totalNeeded: 200,
    totalCompleted: 10,
    estimatedTime: '1 min',
    status: TaskStatus.ACTIVE,
    createdAt: new Date().toISOString()
  }
];

// --- Helpers ---
const getStorage = <T>(key: string, defaultVal: T): T => {
  const stored = localStorage.getItem(key);
  if (!stored) {
    localStorage.setItem(key, JSON.stringify(defaultVal));
    return defaultVal;
  }
  return JSON.parse(stored);
};

const setStorage = (key: string, value: any) => {
  localStorage.setItem(key, JSON.stringify(value));
};

// --- API Methods ---

export const MockAPI = {
  // SETTINGS
  getSystemSettings: async (): Promise<SystemSettings> => {
    return getStorage<SystemSettings>(STORAGE_KEYS.SETTINGS, defaultSettings);
  },

  updateSystemSettings: async (newSettings: SystemSettings): Promise<void> => {
    setStorage(STORAGE_KEYS.SETTINGS, newSettings);
  },

  // AUTH
  login: async (email: string, password: string): Promise<User> => {
    await new Promise(r => setTimeout(r, 800)); 
    const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
    let user = users.find(u => u.email === email);
    
    if (!user) throw new Error('User not found');
    if (user.isSuspended) throw new Error('Account suspended. Contact support.');
    
    // Daily check logic on login to keep UI fresh
    const today = getTodayStr();
    if (user.lastActiveDate !== today) {
      user.tasksDoneToday = 0;
      user.lastActiveDate = today;
      // Update user in storage
      const idx = users.findIndex(u => u.id === user!.id);
      users[idx] = user;
      setStorage(STORAGE_KEYS.USERS, users);
    }

    setStorage(STORAGE_KEYS.SESSION, user);
    return user;
  },

  register: async (fullName: string, email: string, role: UserRole, referralCode?: string, phone?: string): Promise<User> => {
    await new Promise(r => setTimeout(r, 800));
    let users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
    if (users.find(u => u.email === email)) throw new Error('Email already exists');

    const deviceUsageCount = users.filter(u => u.deviceId === navigator.userAgent).length;
    if (deviceUsageCount >= 3) {
      throw new Error('Too many accounts created from this device.');
    }

    const settings = getStorage<SystemSettings>(STORAGE_KEYS.SETTINGS, defaultSettings);

    const newUser: User = {
      id: generateId(),
      fullName,
      email,
      phone,
      role,
      plan: UserPlan.STARTER,
      balance: role === UserRole.ADVERTISER ? 5000 : 0, 
      createdAt: new Date().toISOString(),
      isSuspended: false,
      deviceId: navigator.userAgent,
      referralCode: generateReferralCode(fullName),
      referredBy: referralCode,
      tasksDoneToday: 0,
      lastActiveDate: getTodayStr()
    };

    if (referralCode) {
      const referrer = users.find(u => u.referralCode === referralCode);
      if (referrer) {
        // Bonus based on settings
        newUser.balance += 100; // Standard welcome bonus
        MockAPI.recordTransaction(newUser.id, TransactionType.CREDIT, 100, `Welcome bonus (Ref: ${referralCode})`);
        
        // Configurable referral bonus
        referrer.balance += settings.referralBonus;
        MockAPI.recordTransaction(referrer.id, TransactionType.CREDIT, settings.referralBonus, `Referral bonus from ${fullName}`);
        
        users = users.map(u => u.id === referrer.id ? referrer : u);
      }
    }

    users.push(newUser);
    setStorage(STORAGE_KEYS.USERS, users);
    setStorage(STORAGE_KEYS.SESSION, newUser);
    return newUser;
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  },

  getCurrentUser: (): User | null => {
    const user = getStorage<User | null>(STORAGE_KEYS.SESSION, null);
    // If we have a user, verify they exist in the main DB to get latest balance/status
    if (user) {
       const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
       const freshUser = users.find(u => u.id === user.id);
       return freshUser || null;
    }
    return null;
  },

  updateUser: async (userId: string, updates: Partial<User>): Promise<User> => {
    await new Promise(r => setTimeout(r, 500));
    const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
    const index = users.findIndex(u => u.id === userId);
    
    if (index === -1) throw new Error('User not found');

    const updatedUser = { ...users[index], ...updates };
    users[index] = updatedUser;
    
    setStorage(STORAGE_KEYS.USERS, users);
    
    const currentUser = getStorage<User | null>(STORAGE_KEYS.SESSION, null);
    if (currentUser && currentUser.id === userId) {
      setStorage(STORAGE_KEYS.SESSION, updatedUser);
    }
    
    return updatedUser;
  },

  upgradeUserPlan: async (newPlan: UserPlan): Promise<User> => {
    const currentUser = MockAPI.getCurrentUser();
    if (!currentUser) throw new Error('Unauthorized');

    const settings = getStorage<SystemSettings>(STORAGE_KEYS.SETTINGS, defaultSettings);
    const planConfig = settings.plans[newPlan];
    const price = planConfig.price;

    if (currentUser.balance < price) {
      throw new Error(`Insufficient balance. You need ₦${price.toLocaleString()} to upgrade to ${planConfig.name}.`);
    }

    const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
    const index = users.findIndex(u => u.id === currentUser.id);
    
    if (index === -1) throw new Error('User not found');

    // Deduct balance and update plan
    users[index].balance -= price;
    users[index].plan = newPlan;

    setStorage(STORAGE_KEYS.USERS, users);
    setStorage(STORAGE_KEYS.SESSION, users[index]);

    MockAPI.recordTransaction(currentUser.id, TransactionType.DEBIT, price, `Upgrade to ${planConfig.name} Plan`);

    return users[index];
  },

  // ADMIN FUNCTIONS
  toggleUserSuspension: async (userId: string): Promise<User> => {
    const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
    const index = users.findIndex(u => u.id === userId);
    if (index === -1) throw new Error('User not found');
    
    users[index].isSuspended = !users[index].isSuspended;
    setStorage(STORAGE_KEYS.USERS, users);
    return users[index];
  },

  adminDeleteTask: async (taskId: string): Promise<void> => {
    let tasks = getStorage<Task[]>(STORAGE_KEYS.TASKS, seedTasks);
    tasks = tasks.filter(t => t.id !== taskId);
    setStorage(STORAGE_KEYS.TASKS, tasks);
  },

  adminUpdateTaskStatus: async (taskId: string, status: TaskStatus): Promise<void> => {
    const tasks = getStorage<Task[]>(STORAGE_KEYS.TASKS, seedTasks);
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) throw new Error('Task not found');
    
    const task = tasks[taskIndex];
    const previousStatus = task.status;

    // Refund logic if rejecting a task that was previously paid for
    if (status === TaskStatus.REJECTED && previousStatus !== TaskStatus.REJECTED) {
       const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
       const advertiser = users.find(u => u.id === task.advertiserId);
       if (advertiser) {
          const remainingTasks = task.totalNeeded - task.totalCompleted;
          const refundAmount = remainingTasks * task.pricePerTask;
          
          if (refundAmount > 0) {
             advertiser.balance += refundAmount;
             MockAPI.recordTransaction(advertiser.id, TransactionType.CREDIT, refundAmount, `Refund: Task Rejected - ${task.title}`);
             
             const uIdx = users.findIndex(u => u.id === advertiser.id);
             users[uIdx] = advertiser;
             setStorage(STORAGE_KEYS.USERS, users);
          }
       }
    }

    tasks[taskIndex].status = status;
    setStorage(STORAGE_KEYS.TASKS, tasks);
  },

  getUsers: async (): Promise<User[]> => {
    return getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
  },

  // TASKS
  getTasks: async (): Promise<Task[]> => {
    return getStorage<Task[]>(STORAGE_KEYS.TASKS, seedTasks);
  },

  getAdvertiserStats: async (advertiserId: string): Promise<AdvertiserStats> => {
    const tasks = getStorage<Task[]>(STORAGE_KEYS.TASKS, seedTasks);
    const totalCampaigns = tasks.filter(t => t.advertiserId === advertiserId).length;
    const rating = Math.min(5, Math.max(3, 3.5 + (advertiserId.charCodeAt(0) % 20) / 10));
    return { rating: parseFloat(rating.toFixed(1)), totalCampaigns };
  },

  createTask: async (taskData: Omit<Task, 'id' | 'createdAt' | 'totalCompleted' | 'status' | 'advertiserName'>): Promise<Task> => {
    const currentUser = MockAPI.getCurrentUser();
    if (!currentUser || currentUser.role !== UserRole.ADVERTISER) throw new Error('Unauthorized');

    const settings = getStorage<SystemSettings>(STORAGE_KEYS.SETTINGS, defaultSettings);
    if (taskData.pricePerTask < settings.minTaskPrice) {
        throw new Error(`Task price must be at least ₦${settings.minTaskPrice}`);
    }

    const cost = taskData.pricePerTask * taskData.totalNeeded;
    if (currentUser.balance < cost) throw new Error(`Insufficient funds. You need ₦${cost} to publish this.`);

    const tasks = getStorage<Task[]>(STORAGE_KEYS.TASKS, seedTasks);
    const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);

    const updatedUsers = users.map(u => {
      if (u.id === currentUser.id) {
        return { ...u, balance: u.balance - cost };
      }
      return u;
    });
    setStorage(STORAGE_KEYS.USERS, updatedUsers);
    setStorage(STORAGE_KEYS.SESSION, {...currentUser, balance: currentUser.balance - cost});

    const newTask: Task = {
      id: generateId(),
      ...taskData,
      advertiserName: currentUser.fullName,
      status: TaskStatus.PENDING_APPROVAL, // Default to pending
      totalCompleted: 0,
      createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);
    setStorage(STORAGE_KEYS.TASKS, tasks);

    MockAPI.recordTransaction(currentUser.id, TransactionType.DEBIT, cost, `Created task (Pending): ${newTask.title}`);

    return newTask;
  },

  // SUBMISSIONS
  submitTask: async (taskId: string, proof: string, screenshotUrl?: string): Promise<Submission> => {
    const currentUser = MockAPI.getCurrentUser();
    if (!currentUser) throw new Error('Unauthorized');
    
    const settings = getStorage<SystemSettings>(STORAGE_KEYS.SETTINGS, defaultSettings);
    const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
    
    // Refresh user logic to ensure daily limit count is accurate
    const freshUser = users.find(u => u.id === currentUser.id);
    if (!freshUser) throw new Error('User error');

    const today = getTodayStr();
    if (freshUser.lastActiveDate !== today) {
        freshUser.tasksDoneToday = 0;
        freshUser.lastActiveDate = today;
    }

    // Check Limits
    const planConfig = settings.plans[freshUser.plan];
    if (planConfig.dailyLimit !== -1 && freshUser.tasksDoneToday >= planConfig.dailyLimit) {
        throw new Error(`Daily limit reached for ${planConfig.name} plan. Upgrade to do more tasks!`);
    }

    const submissions = getStorage<Submission[]>(STORAGE_KEYS.SUBMISSIONS, []);
    
    const existing = submissions.find(s => s.taskId === taskId && s.userId === currentUser.id);
    if (existing) throw new Error('You have already submitted this task.');

    const tasks = getStorage<Task[]>(STORAGE_KEYS.TASKS, seedTasks);
    const task = tasks.find(t => t.id === taskId);
    if (!task) throw new Error('Task not found');

    if (task.totalCompleted >= task.totalNeeded) {
        throw new Error('Task quota reached. No more submissions allowed.');
    }

    const newSubmission: Submission = {
      id: generateId(),
      taskId,
      userId: currentUser.id,
      userName: currentUser.fullName,
      taskTitle: task.title,
      proofLink: proof,
      screenshotUrl: screenshotUrl,
      status: SubmissionStatus.PENDING,
      earnings: task.pricePerTask, // Base earning, multiplier applied on approval
      createdAt: new Date().toISOString()
    };

    // Increment local daily count
    freshUser.tasksDoneToday += 1;
    const uIdx = users.findIndex(u => u.id === freshUser.id);
    users[uIdx] = freshUser;
    setStorage(STORAGE_KEYS.USERS, users);
    setStorage(STORAGE_KEYS.SESSION, freshUser); // Update session too

    submissions.unshift(newSubmission);
    setStorage(STORAGE_KEYS.SUBMISSIONS, submissions);
    return newSubmission;
  },

  getSubmissions: async (userId?: string, advertiserId?: string): Promise<Submission[]> => {
    let submissions = getStorage<Submission[]>(STORAGE_KEYS.SUBMISSIONS, []);
    if (userId) submissions = submissions.filter(s => s.userId === userId);
    if (advertiserId) {
      const tasks = getStorage<Task[]>(STORAGE_KEYS.TASKS, seedTasks);
      const advTaskIds = tasks.filter(t => t.advertiserId === advertiserId).map(t => t.id);
      submissions = submissions.filter(s => advTaskIds.includes(s.taskId));
    }
    return submissions;
  },

  reviewSubmission: async (submissionId: string, status: SubmissionStatus.APPROVED | SubmissionStatus.REJECTED): Promise<void> => {
    const submissions = getStorage<Submission[]>(STORAGE_KEYS.SUBMISSIONS, []);
    const tasks = getStorage<Task[]>(STORAGE_KEYS.TASKS, seedTasks);
    const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
    const settings = getStorage<SystemSettings>(STORAGE_KEYS.SETTINGS, defaultSettings);
    
    const subIdx = submissions.findIndex(s => s.id === submissionId);
    if (subIdx === -1) throw new Error('Submission not found');
    
    const submission = submissions[subIdx];
    const currentStatus = submission.status;

    if (currentStatus === status) return; // No change necessary

    const worker = users.find(u => u.id === submission.userId);
    if (!worker) throw new Error('Worker not found');
    const wIdx = users.findIndex(u => u.id === worker.id);

    const tIdx = tasks.findIndex(t => t.id === submission.taskId);
    const task = tasks[tIdx];

    // Calculate Earnings with Plan Multiplier
    // We calculate what they SHOULD earn if approved now.
    const plan = worker.plan;
    const multiplier = settings.plans[plan].earningsMultiplier || 1;
    // If existing earnings are stored (e.g. from a previous approval), use those to revert.
    // Otherwise use current calculation.
    const earningAmount = Math.floor((task?.pricePerTask || submission.earnings) * multiplier);

    // REVERT PREVIOUS EFFECTS
    if (currentStatus === SubmissionStatus.APPROVED) {
        // It was previously approved, so we must debit the user and decrease completion count
        const amountToDeduct = submission.earnings; // Use the amount that was actually paid
        worker.balance -= amountToDeduct;
        if (tIdx > -1 && tasks[tIdx].totalCompleted > 0) {
            tasks[tIdx].totalCompleted -= 1;
        }
        MockAPI.recordTransaction(worker.id, TransactionType.DEBIT, amountToDeduct, `Reversal: Submission for ${submission.taskTitle} changed from Approved`);
    }

    // APPLY NEW EFFECTS
    if (status === SubmissionStatus.APPROVED) {
        // New status is Approved, so credit user and increase count
        worker.balance += earningAmount;
        if (tIdx > -1) {
            tasks[tIdx].totalCompleted += 1;
        }
        // Update submission with the actual amount paid
        submissions[subIdx].earnings = earningAmount;
        MockAPI.recordTransaction(worker.id, TransactionType.CREDIT, earningAmount, `Approved: ${submission.taskTitle} (${multiplier}x Boost)`);
    }

    // Update Status
    submissions[subIdx].status = status;
    
    setStorage(STORAGE_KEYS.SUBMISSIONS, submissions);
    setStorage(STORAGE_KEYS.TASKS, tasks);
    users[wIdx] = worker;
    setStorage(STORAGE_KEYS.USERS, users);
  },

  // WALLET & TRANSACTIONS
  fundWallet: async (amount: number): Promise<User> => {
    const currentUser = MockAPI.getCurrentUser();
    if (!currentUser) throw new Error('Unauthorized');

    const settings = getStorage<SystemSettings>(STORAGE_KEYS.SETTINGS, defaultSettings);
    if (amount < settings.depositMinimum) {
       throw new Error(`Minimum deposit amount is ₦${settings.depositMinimum.toLocaleString()}`);
    }

    const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
    const index = users.findIndex(u => u.id === currentUser.id);
    if (index === -1) throw new Error('User not found');

    users[index].balance += amount;
    setStorage(STORAGE_KEYS.USERS, users);
    setStorage(STORAGE_KEYS.SESSION, users[index]);
    
    MockAPI.recordTransaction(currentUser.id, TransactionType.CREDIT, amount, `Wallet Deposit`);
    return users[index];
  },

  getTransactions: async (userId: string): Promise<Transaction[]> => {
    const txs = getStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    return txs.filter(t => t.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  recordTransaction: (userId: string, type: TransactionType, amount: number, description: string) => {
    const txs = getStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    txs.push({
      id: generateId(),
      userId,
      type,
      amount,
      description,
      reference: 'REF-' + generateId().toUpperCase(),
      createdAt: new Date().toISOString(),
      status: 'SUCCESS'
    });
    setStorage(STORAGE_KEYS.TRANSACTIONS, txs);
  },

  // WITHDRAWALS
  requestWithdrawal: async (amount: number, bankDetails: string): Promise<void> => {
    const currentUser = MockAPI.getCurrentUser();
    if (!currentUser) throw new Error('Unauthorized');

    const settings = getStorage<SystemSettings>(STORAGE_KEYS.SETTINGS, defaultSettings);
    if (amount < settings.withdrawalMinimum) {
      throw new Error(`Minimum withdrawal is ₦${settings.withdrawalMinimum}`);
    }
    if (amount > currentUser.balance) {
       throw new Error('Insufficient balance');
    }

    const wReqs = getStorage<WithdrawalRequest[]>(STORAGE_KEYS.WITHDRAWALS, []);
    wReqs.push({
      id: generateId(),
      userId: currentUser.id,
      userName: currentUser.fullName,
      amount,
      bankDetails,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    });
    setStorage(STORAGE_KEYS.WITHDRAWALS, wReqs);
    
    // Deduct balance temporarily or just mark? 
    // Usually we deduct immediately.
    const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
    const uIdx = users.findIndex(u => u.id === currentUser.id);
    users[uIdx].balance -= amount;
    setStorage(STORAGE_KEYS.USERS, users);
    setStorage(STORAGE_KEYS.SESSION, users[uIdx]);

    MockAPI.recordTransaction(currentUser.id, TransactionType.DEBIT, amount, 'Withdrawal Request');
  },

  getWithdrawalRequests: async (): Promise<WithdrawalRequest[]> => {
    return getStorage<WithdrawalRequest[]>(STORAGE_KEYS.WITHDRAWALS, []);
  },

  processWithdrawal: async (requestId: string, status: 'APPROVED' | 'REJECTED'): Promise<void> => {
    const wReqs = getStorage<WithdrawalRequest[]>(STORAGE_KEYS.WITHDRAWALS, []);
    const idx = wReqs.findIndex(w => w.id === requestId);
    if (idx === -1) throw new Error('Request not found');

    const wReq = wReqs[idx];
    if (wReq.status !== 'PENDING') throw new Error('Already processed');

    wReqs[idx].status = status;
    setStorage(STORAGE_KEYS.WITHDRAWALS, wReqs);

    if (status === 'REJECTED') {
      // Refund
      const users = getStorage<User[]>(STORAGE_KEYS.USERS, seedUsers);
      const uIdx = users.findIndex(u => u.id === wReq.userId);
      if (uIdx > -1) {
        users[uIdx].balance += wReq.amount;
        setStorage(STORAGE_KEYS.USERS, users);
        MockAPI.recordTransaction(wReq.userId, TransactionType.CREDIT, wReq.amount, 'Refund: Withdrawal Rejected');
      }
    }
  }
};