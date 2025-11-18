export enum UserRole {
  USER = 'USER',
  ADVERTISER = 'ADVERTISER',
  ADMIN = 'ADMIN'
}

export enum UserPlan {
  STARTER = 'STARTER',
  EXPERT = 'EXPERT',
  MASTER = 'MASTER'
}

export enum TaskStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED'
}

export enum SubmissionStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export enum TransactionType {
  CREDIT = 'CREDIT',
  DEBIT = 'DEBIT'
}

export interface BankDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  plan: UserPlan;
  balance: number;
  phone?: string;
  bankDetails?: BankDetails;
  deviceId?: string;
  createdAt: string;
  isSuspended: boolean;
  referralCode: string;
  referredBy?: string;
  
  // Daily Limits Tracking
  tasksDoneToday: number;
  lastActiveDate: string; // YYYY-MM-DD
}

export interface PlanConfig {
  price: number;
  dailyLimit: number; // -1 for unlimited
  earningsMultiplier: number;
  name: string;
}

export interface SystemSettings {
  referralBonus: number;
  withdrawalMinimum: number;
  depositMinimum: number;
  minTaskPrice: number;
  plans: {
    [UserPlan.STARTER]: PlanConfig;
    [UserPlan.EXPERT]: PlanConfig;
    [UserPlan.MASTER]: PlanConfig;
  };
}

export interface Task {
  id: string;
  advertiserId: string;
  advertiserName: string;
  title: string;
  platform: 'Facebook' | 'Instagram' | 'Twitter' | 'TikTok' | 'YouTube' | 'Other';
  link: string;
  instructions: string;
  pricePerTask: number;
  totalNeeded: number;
  totalCompleted: number;
  estimatedTime?: string;
  status: TaskStatus;
  createdAt: string;
}

export interface Submission {
  id: string;
  taskId: string;
  userId: string;
  userName: string;
  taskTitle: string;
  proofLink?: string;
  screenshotUrl?: string;
  status: SubmissionStatus;
  createdAt: string;
  earnings: number;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  description: string;
  reference: string;
  createdAt: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  bankDetails: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface AdvertiserStats {
  rating: number;
  totalCampaigns: number;
}