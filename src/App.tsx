import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Upload, 
  Settings, 
  LogOut, 
  Search, 
  Bell, 
  Moon, 
  Sun, 
  FileText, 
  Link as LinkIcon, 
  Code, 
  File,
  Plus,
  Shield,
  ShieldAlert,
  Download,
  Filter,
  Globe,
  History,
  User as UserIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User, ContentItem, ActivityLog } from './types';

// --- Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false, type = 'button' }: any) => {
  const variants: any = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
    secondary: 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    ghost: 'bg-transparent text-gray-500 hover:bg-gray-100'
  };
  return (
    <button 
      type={type}
      disabled={disabled}
      onClick={onClick} 
      className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const Input = ({ label, ...props }: any) => (
  <div className="space-y-1">
    {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
    <input 
      {...props} 
      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
    />
  </div>
);

const Card = ({ children, className = '' }: any) => (
  <div className={`bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden ${className}`}>
    {children}
  </div>
);

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [view, setView] = useState<'dashboard' | 'users' | 'upload' | 'logs'>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [notifications, setNotifications] = useState<string[]>([]);
  const [language, setLanguage] = useState<'EN' | 'BN'>('EN');

  // Data states
  const [users, setUsers] = useState<User[]>([]);
  const [content, setContent] = useState<ContentItem[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  // Auth states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      fetchData();
    }
  }, [token]);

  const fetchData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const contentRes = await fetch('/api/content', { headers });
      const contentData = await contentRes.json();
      setContent(contentData);

      if (user?.role === 'admin' || !user) {
        // Re-fetch user profile if needed or check role
        const usersRes = await fetch('/api/users', { headers });
        if (usersRes.ok) {
          const usersData = await usersRes.json();
          setUsers(usersData);
        }

        const logsRes = await fetch('/api/logs', { headers });
        if (logsRes.ok) {
          const logsData = await logsRes.json();
          setLogs(logsData);
        }
      }
    } catch (err) {
      console.error('Fetch error:', err);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('token', data.token);
        addNotification('Login successful!');
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Connection failed');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
  };

  const addNotification = (msg: string) => {
    setNotifications(prev => [msg, ...prev].slice(0, 5));
    setTimeout(() => setNotifications(prev => prev.filter(n => n !== msg)), 5000);
  };

  const handleAddUser = async (e: any) => {
    e.preventDefault();
    const email = e.target.email.value;
    const password = e.target.password.value;
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ email, password })
      });
      if (res.ok) {
        addNotification(`User ${email} added`);
        fetchData();
        e.target.reset();
      }
    } catch (err) {
      addNotification('Failed to add user');
    }
  };

  const toggleUserStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'blocked' : 'active';
    try {
      const res = await fetch(`/api/users/${id}/status`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        addNotification(`User ${newStatus === 'blocked' ? 'blocked' : 'unblocked'}`);
        fetchData();
      }
    } catch (err) {
      addNotification('Failed to update status');
    }
  };

  const handleUpload = async (e: any) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    try {
      const res = await fetch('/api/content', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (res.ok) {
        addNotification('Content uploaded successfully');
        fetchData();
        e.target.reset();
      }
    } catch (err) {
      addNotification('Upload failed');
    }
  };

  const filteredContent = content.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (!token) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full"
        >
          <Card className="p-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Shield size={32} />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Mahamud Hub</h1>
              <p className="text-gray-500">Sign in to access your dashboard</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <Input 
                label="Email Address" 
                type="email" 
                placeholder="admin@mahamud.com" 
                value={loginEmail}
                onChange={(e: any) => setLoginEmail(e.target.value)}
                required
              />
              <Input 
                label="Password" 
                type="password" 
                placeholder="••••••••" 
                value={loginPassword}
                onChange={(e: any) => setLoginPassword(e.target.value)}
                required
              />
              {error && <p className="text-sm text-red-600 font-medium">{error}</p>}
              <Button type="submit" className="w-full">Sign In</Button>
            </form>
            
            <div className="mt-6 pt-6 border-t border-gray-100 text-center">
              <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold">Demo Credentials</p>
              <p className="text-xs text-gray-500 mt-2">Admin: admin@mahamud.com / 1234567890</p>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Sidebar */}
      <aside className={`w-64 border-r ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} hidden md:flex flex-col`}>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center">
              <Shield size={20} />
            </div>
            <span className="font-bold text-xl">Mahamud</span>
          </div>

          <nav className="space-y-1">
            <SidebarItem active={view === 'dashboard'} icon={<LayoutDashboard size={20} />} label="Dashboard" onClick={() => setView('dashboard')} />
            {user?.role === 'admin' && (
              <>
                <SidebarItem active={view === 'users'} icon={<Users size={20} />} label="Users" onClick={() => setView('users')} />
                <SidebarItem active={view === 'upload'} icon={<Upload size={20} />} label="Uploader" onClick={() => setView('upload')} />
                <SidebarItem active={view === 'logs'} icon={<History size={20} />} label="Activity Logs" onClick={() => setView('logs')} />
              </>
            )}
          </nav>
        </div>

        <div className="mt-auto p-6 border-t border-gray-100">
          <SidebarItem icon={<LogOut size={20} />} label="Logout" onClick={handleLogout} className="text-red-600 hover:bg-red-50" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className={`h-16 border-b flex items-center justify-between px-8 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center gap-4 flex-1">
            <div className="relative max-w-md w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Search content..." 
                className={`w-full pl-10 pr-4 py-2 rounded-lg border focus:ring-2 focus:ring-indigo-500 outline-none ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200'}`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button onClick={() => setLanguage(l => l === 'EN' ? 'BN' : 'EN')} className="p-2 hover:bg-gray-100 rounded-lg flex items-center gap-1 text-sm font-medium">
              <Globe size={18} /> {language}
            </button>
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 hover:bg-gray-100 rounded-lg">
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <div className="relative">
              <button className="p-2 hover:bg-gray-100 rounded-lg relative">
                <Bell size={20} />
                {notifications.length > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>}
              </button>
            </div>
            <div className="flex items-center gap-3 pl-4 border-l">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold">{user?.email}</p>
                <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
              </div>
              <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                <UserIcon size={20} className="text-gray-500" />
              </div>
            </div>
          </div>
        </header>

        {/* Viewport */}
        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {view === 'dashboard' && (
              <motion.div key="dashboard" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-3xl font-bold">Dashboard</h2>
                  <div className="flex gap-2">
                    <select 
                      className="px-4 py-2 border rounded-lg bg-white outline-none"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                      <option>All</option>
                      <option>Apps</option>
                      <option>Source Code</option>
                      <option>Files</option>
                      <option>Links</option>
                    </select>
                    <Button variant="secondary" onClick={() => {
                      const csv = content.map(c => `${c.title},${c.type},${c.category},${c.createdAt}`).join('\n');
                      const blob = new Blob([csv], { type: 'text/csv' });
                      const url = window.URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'content-export.csv';
                      a.click();
                    }}>
                      <Download size={18} /> Export
                    </Button>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard label="Total Content" value={content.length} icon={<FileText className="text-blue-600" />} />
                  <StatCard label="Active Users" value={users.filter(u => u.status === 'active').length} icon={<Users className="text-green-600" />} />
                  <StatCard label="Blocked Users" value={users.filter(u => u.status === 'blocked').length} icon={<ShieldAlert className="text-red-600" />} />
                  <StatCard label="Account Status" value={user?.status === 'active' ? 'Live' : 'Blocked'} icon={<Shield className="text-indigo-600" />} />
                </div>

                {/* Content Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredContent.map(item => (
                    <ContentCard key={item.id} item={item} />
                  ))}
                  {filteredContent.length === 0 && (
                    <div className="col-span-full py-20 text-center text-gray-500">
                      No content found matching your search.
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {view === 'users' && user?.role === 'admin' && (
              <motion.div key="users" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-3xl font-bold">User Management</h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <Card className="p-6 h-fit">
                    <h3 className="text-lg font-bold mb-4">Add New User</h3>
                    <form onSubmit={handleAddUser} className="space-y-4">
                      <Input name="email" label="Email Address" type="email" required />
                      <Input name="password" label="Password" type="password" required />
                      <Button type="submit" className="w-full"><Plus size={18} /> Create User</Button>
                    </form>
                  </Card>

                  <Card className="lg:col-span-2">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase">User</th>
                          <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase">Status</th>
                          <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase">Joined</th>
                          <th className="px-6 py-4 text-right text-xs font-bold text-gray-500 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {users.map(u => (
                          <tr key={u.id}>
                            <td className="px-6 py-4">
                              <p className="font-medium">{u.email}</p>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${u.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {u.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-500">
                              {new Date(u.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <Button 
                                variant={u.status === 'active' ? 'danger' : 'primary'} 
                                onClick={() => toggleUserStatus(u.id, u.status)}
                                className="text-xs py-1 px-3"
                              >
                                {u.status === 'active' ? 'Block' : 'Unblock'}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </Card>
                </div>
              </motion.div>
            )}

            {view === 'upload' && user?.role === 'admin' && (
              <motion.div key="upload" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="max-w-2xl mx-auto">
                <Card className="p-8">
                  <h2 className="text-2xl font-bold mb-6">Universal Uploader</h2>
                  <form onSubmit={handleUpload} className="space-y-6">
                    <Input name="title" label="Content Title" placeholder="e.g. Project Source Code" required />
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">Type</label>
                        <select name="type" className="w-full px-4 py-2 border rounded-lg outline-none">
                          <option value="file">File / App</option>
                          <option value="link">External Link</option>
                          <option value="text">Text Content</option>
                          <option value="code">Source Code</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">Category</label>
                        <select name="category" className="w-full px-4 py-2 border rounded-lg outline-none">
                          <option>Apps</option>
                          <option>Source Code</option>
                          <option>Files</option>
                          <option>Links</option>
                          <option>General</option>
                        </select>
                      </div>
                    </div>

                    <Input name="link" label="URL (Optional if uploading file)" placeholder="https://..." />
                    
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-gray-700">Upload File</label>
                      <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-indigo-500 transition-colors cursor-pointer">
                        <input type="file" name="file" className="hidden" id="file-upload" onChange={(e) => {
                          const label = document.getElementById('file-label');
                          if (label && e.target.files?.[0]) label.innerText = e.target.files[0].name;
                        }} />
                        <label htmlFor="file-upload" className="cursor-pointer">
                          <Upload className="mx-auto text-gray-400 mb-2" size={32} />
                          <p id="file-label" className="text-sm text-gray-500">Click to browse or drag and drop file</p>
                        </label>
                      </div>
                    </div>

                    <Button type="submit" className="w-full py-3 text-lg">Publish Content</Button>
                  </form>
                </Card>
              </motion.div>
            )}

            {view === 'logs' && user?.role === 'admin' && (
              <motion.div key="logs" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                <h2 className="text-3xl font-bold">Activity Logs</h2>
                <Card>
                  <div className="divide-y">
                    {logs.map((log, i) => (
                      <div key={i} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
                            <History size={16} />
                          </div>
                          <p className="font-medium">{log.action}</p>
                        </div>
                        <p className="text-sm text-gray-400">{new Date(log.timestamp).toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Notifications Toast */}
      <div className="fixed bottom-8 right-8 space-y-2 z-50">
        <AnimatePresence>
          {notifications.map((n, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-gray-900 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3"
            >
              <Bell size={18} className="text-indigo-400" />
              <span className="text-sm font-medium">{n}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// --- Sub-components ---

const SidebarItem = ({ icon, label, active, onClick, className = '' }: any) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${active ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-50'} ${className}`}
  >
    {icon}
    <span className="font-medium">{label}</span>
  </button>
);

const StatCard = ({ label, value, icon }: any) => (
  <Card className="p-6">
    <div className="flex items-center justify-between mb-2">
      <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center">
        {icon}
      </div>
    </div>
    <p className="text-sm text-gray-500 font-medium">{label}</p>
    <h4 className="text-2xl font-bold mt-1">{value}</h4>
  </Card>
);

const ContentCard = ({ item }: any) => {
  const icons = {
    file: <File className="text-blue-500" />,
    link: <LinkIcon className="text-green-500" />,
    text: <FileText className="text-orange-500" />,
    code: <Code className="text-purple-500" />
  };

  return (
    <Card className="group hover:border-indigo-300 transition-all duration-300">
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center group-hover:bg-indigo-50 transition-colors">
            {icons[item.type]}
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 bg-gray-50 px-2 py-1 rounded">
            {item.category}
          </span>
        </div>
        <h5 className="font-bold text-gray-900 mb-1 line-clamp-1">{item.title}</h5>
        <p className="text-xs text-gray-500 mb-4">Added {new Date(item.createdAt).toLocaleDateString()}</p>
        
        <div className="flex gap-2">
          {item.url && (
            <a 
              href={item.url} 
              target="_blank" 
              rel="noreferrer" 
              className="flex-1 bg-indigo-600 text-white text-center py-2 rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
            >
              {item.type === 'file' ? <Download size={16} /> : <Globe size={16} />}
              {item.type === 'file' ? 'Download' : 'Open'}
            </a>
          )}
          <button className="p-2 border rounded-lg hover:bg-gray-50 text-gray-400 hover:text-indigo-600 transition-colors">
            <Plus size={18} />
          </button>
        </div>
      </div>
    </Card>
  );
};
