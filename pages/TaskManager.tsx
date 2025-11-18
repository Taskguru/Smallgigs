import React, { useEffect, useState } from 'react';
import { Task, User, Submission, SubmissionStatus, TaskStatus } from '../types';
import { MockAPI } from '../services/mockBackend';
import { GeminiService } from '../services/geminiService';

interface TaskManagerProps {
  user: User;
}

export const TaskManager: React.FC<TaskManagerProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'create' | 'manage' | 'review'>('create');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [myTasks, setMyTasks] = useState<Task[]>([]);
  
  // Form State
  const [taskForm, setTaskForm] = useState({
    title: '',
    platform: 'Twitter',
    link: '',
    instructions: '',
    pricePerTask: 20, // Default Naira price
    totalNeeded: 50,
    estimatedTime: '1 min'
  });
  
  const [aiSafetyCheck, setAiSafetyCheck] = useState<{checked: boolean, safe: boolean, reason: string}>({ checked: false, safe: true, reason: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'review') {
      MockAPI.getSubmissions(undefined, user.id).then(data => {
        setSubmissions(data.filter(s => s.status === SubmissionStatus.PENDING));
      });
    }
    if (activeTab === 'manage') {
      MockAPI.getTasks().then(allTasks => {
         setMyTasks(allTasks.filter(t => t.advertiserId === user.id));
      });
    }
  }, [activeTab, user.id]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // 1. AI Safety Check
    const analysis = await GeminiService.analyzeTaskSafety(taskForm.title, taskForm.instructions);
    setAiSafetyCheck({ checked: true, safe: analysis.isSafe, reason: analysis.reason });

    if (!analysis.isSafe) {
      setLoading(false);
      return; // Block submission
    }

    try {
      await MockAPI.createTask({
        ...taskForm,
        platform: taskForm.platform as any,
        advertiserId: user.id,
      });
      alert('Campaign created successfully! It is now pending admin approval.');
      setTaskForm({ title: '', platform: 'Twitter', link: '', instructions: '', pricePerTask: 20, totalNeeded: 50, estimatedTime: '1 min' });
      setAiSafetyCheck({ checked: false, safe: true, reason: '' });
      setActiveTab('manage'); // Switch to manage view to see the pending task
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (id: string, status: SubmissionStatus.APPROVED | SubmissionStatus.REJECTED) => {
    try {
      await MockAPI.reviewSubmission(id, status);
      setSubmissions(submissions.filter(s => s.id !== id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('create')}
            className={`${activeTab === 'create' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Create Campaign
          </button>
          <button
            onClick={() => setActiveTab('manage')}
            className={`${activeTab === 'manage' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            My Campaigns
          </button>
          <button
            onClick={() => setActiveTab('review')}
            className={`${activeTab === 'review' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Review Submissions
          </button>
        </nav>
      </div>

      {activeTab === 'create' && (
        <div className="max-w-2xl mx-auto bg-white shadow rounded-lg p-6">
           <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Micro-Task</h3>
           <div className="bg-blue-50 p-3 rounded text-sm text-blue-800 mb-4">
              Note: All new campaigns require admin approval before going live on the marketplace.
           </div>
           
           {!aiSafetyCheck.safe && (
             <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
               <strong>Safety Alert:</strong> The AI flagged this task. {aiSafetyCheck.reason}
             </div>
           )}

           <form onSubmit={handleCreateTask} className="space-y-4">
             <div>
               <label className="block text-sm font-medium text-gray-700">Task Title</label>
               <input type="text" required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500" 
                 value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} placeholder="e.g., Follow us on Twitter"/>
             </div>
             
             <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Platform</label>
                  <select className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500"
                    value={taskForm.platform} onChange={e => setTaskForm({...taskForm, platform: e.target.value})}>
                    {['Twitter', 'Facebook', 'Instagram', 'TikTok', 'YouTube', 'Other'].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Target Link</label>
                  <input type="url" required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500"
                    value={taskForm.link} onChange={e => setTaskForm({...taskForm, link: e.target.value})} />
                </div>
             </div>

             <div>
               <label className="block text-sm font-medium text-gray-700">Detailed Instructions</label>
               <textarea required rows={3} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500"
                  value={taskForm.instructions} onChange={e => setTaskForm({...taskForm, instructions: e.target.value})} placeholder="e.g., 1. Click link, 2. Click Follow, 3. Take screenshot"></textarea>
             </div>

             <div className="grid grid-cols-3 gap-4 bg-gray-50 p-4 rounded">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Price per Task (₦)</label>
                  <input type="number" min="10" step="5" required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500"
                    value={taskForm.pricePerTask} onChange={e => setTaskForm({...taskForm, pricePerTask: parseFloat(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Quantity</label>
                  <input type="number" min="10" step="1" required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500"
                    value={taskForm.totalNeeded} onChange={e => setTaskForm({...taskForm, totalNeeded: parseInt(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Est. Time</label>
                  <input type="text" required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500"
                    value={taskForm.estimatedTime} onChange={e => setTaskForm({...taskForm, estimatedTime: e.target.value})} placeholder="e.g. 2 mins" />
                </div>
             </div>

             <div className="flex justify-between items-center pt-4">
                <div className="text-sm text-gray-500">
                  Total Cost: <span className="font-bold text-gray-900">₦{(taskForm.pricePerTask * taskForm.totalNeeded).toLocaleString()}</span>
                </div>
                <button type="submit" disabled={loading} className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none disabled:opacity-50">
                  {loading ? 'Processing...' : 'Publish Campaign'}
                </button>
             </div>
           </form>
        </div>
      )}

      {activeTab === 'manage' && (
         <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <h3 className="px-4 py-5 sm:px-6 text-lg font-medium text-gray-900">My Campaigns</h3>
            {myTasks.length === 0 ? (
               <div className="px-4 py-12 text-center text-gray-500">You haven't posted any tasks yet.</div>
            ) : (
               <ul className="divide-y divide-gray-200">
                  {myTasks.map(task => (
                     <li key={task.id} className="px-4 py-4 sm:px-6 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                           <div>
                              <p className="text-sm font-bold text-gray-900">{task.title}</p>
                              <div className="text-xs text-gray-500 mt-1">
                                 Progress: {task.totalCompleted} / {task.totalNeeded}
                              </div>
                           </div>
                           <div className="flex items-center">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                ${task.status === TaskStatus.ACTIVE ? 'bg-green-100 text-green-800' : 
                                  task.status === TaskStatus.PENDING_APPROVAL ? 'bg-yellow-100 text-yellow-800' :
                                  task.status === TaskStatus.REJECTED ? 'bg-red-100 text-red-800' : 
                                  'bg-gray-100 text-gray-800'}`}>
                                {task.status.replace('_', ' ')}
                              </span>
                           </div>
                        </div>
                     </li>
                  ))}
               </ul>
            )}
         </div>
      )}

      {activeTab === 'review' && (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <h3 className="px-4 py-5 sm:px-6 text-lg font-medium text-gray-900">Pending Submissions</h3>
          {submissions.length === 0 ? (
            <div className="px-4 py-12 text-center text-gray-500">No pending submissions to review.</div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {submissions.map((submission) => (
                <li key={submission.id} className="px-4 py-4 sm:px-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-blue-600 truncate">{submission.taskTitle}</p>
                      <p className="text-sm text-gray-500">Submitted by: {submission.userName}</p>
                      {submission.proofLink && (
                        <a href={submission.proofLink} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-600 underline mt-1 block">
                          View Proof Link
                        </a>
                      )}
                    </div>
                    <div className="flex space-x-2">
                       <button onClick={() => handleReview(submission.id, SubmissionStatus.APPROVED)} className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-green-600 hover:bg-green-700">
                         Approve
                       </button>
                       <button onClick={() => handleReview(submission.id, SubmissionStatus.REJECTED)} className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-red-600 hover:bg-red-700">
                         Reject
                       </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};