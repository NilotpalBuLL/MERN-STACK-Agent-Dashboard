import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { LogOut, UserPlus, Upload, Users, List, TrendingUp, CheckCircle2, Sparkles } from 'lucide-react';

const AdminDashboard = ({ user, onLogout }) => {
  const [agents, setAgents] = useState([]);
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [showAddAgent, setShowAddAgent] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [activeTab, setActiveTab] = useState('agents');

  const [agentForm, setAgentForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
  });

  useEffect(() => {
    fetchAgents();
    fetchDistributions();
  }, []);

  const fetchAgents = async () => {
    try {
      const response = await axios.get('/agents');
      setAgents(response.data);
    } catch (error) {
      toast.error('Failed to fetch agents');
    } finally {
      setLoading(false);
    }
  };

  const fetchDistributions = async () => {
    try {
      const response = await axios.get('/distributions');
      setDistributions(response.data);
    } catch (error) {
      toast.error('Failed to fetch distributions');
    }
  };

  const handleAddAgent = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/agents', agentForm);
      toast.success('Agent added successfully! 🎉');
      setShowAddAgent(false);
      setAgentForm({ name: '', email: '', mobile: '', password: '' });
      fetchAgents();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add agent');
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile) {
      toast.error('Please select a file');
      return;
    }

    if (agents.length === 0) {
      toast.error('Please add agents first before uploading CSV');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);

    setUploadLoading(true);
    try {
      const response = await axios.post('/upload-csv', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      toast.success(response.data.message + ' ✨');
      toast.info(`Distributed ${response.data.total_records} records among ${response.data.agents_count} agents`);
      setSelectedFile(null);
      fetchDistributions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upload CSV');
    } finally {
      setUploadLoading(false);
    }
  };

  const groupedDistributions = distributions.reduce((acc, dist) => {
    if (!acc[dist.agent_id]) {
      acc[dist.agent_id] = {
        agent_name: dist.agent_name,
        agent_email: dist.agent_email,
        items: [],
      };
    }
    acc[dist.agent_id].items.push(dist);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-slate-600 font-medium">Loading dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50" data-testid="admin-dashboard">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-slate-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                <Users className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Admin Dashboard</h1>
                <p className="text-sm text-slate-600">Welcome, {user.name} 👋</p>
              </div>
            </div>
            <Button
              onClick={onLogout}
              variant="outline"
              className="border-slate-300 hover:bg-red-50 hover:border-red-300 hover:text-red-600 transition-all duration-200"
              data-testid="logout-button"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <CardHeader className="pb-3 relative z-10">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-medium text-white/90">Total Agents</CardTitle>
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <Users className="h-5 w-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <p className="text-4xl font-bold">{agents.length}</p>
              <p className="text-blue-100 text-sm mt-1 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                Active agents
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <CardHeader className="pb-3 relative z-10">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-medium text-white/90">Total Records</CardTitle>
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <List className="h-5 w-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <p className="text-4xl font-bold">{distributions.length}</p>
              <p className="text-indigo-100 text-sm mt-1 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Distributed
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-pink-600 border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <CardHeader className="pb-3 relative z-10">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-medium text-white/90">Distributions</CardTitle>
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <Upload className="h-5 w-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <p className="text-4xl font-bold">{Object.keys(groupedDistributions).length}</p>
              <p className="text-purple-100 text-sm mt-1 flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                Agents served
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white border border-slate-200 shadow-md p-1 h-auto">
            <TabsTrigger 
              value="agents" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-indigo-600 data-[state=active]:text-white transition-all duration-200 px-6 py-2.5"
            >
              <Users className="h-4 w-4 mr-2" />
              Agents
            </TabsTrigger>
            <TabsTrigger 
              value="upload" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-indigo-600 data-[state=active]:text-white transition-all duration-200 px-6 py-2.5"
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload CSV
            </TabsTrigger>
            <TabsTrigger 
              value="distributions" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-indigo-600 data-[state=active]:text-white transition-all duration-200 px-6 py-2.5"
            >
              <List className="h-4 w-4 mr-2" />
              Distributions
            </TabsTrigger>
          </TabsList>

          {/* Agents Tab */}
          <TabsContent value="agents" className="space-y-4">
            <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl text-slate-800">Agents Management</CardTitle>
                    <CardDescription>Add and manage your agents</CardDescription>
                  </div>
                  <Dialog open={showAddAgent} onOpenChange={setShowAddAgent}>
                    <DialogTrigger asChild>
                      <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-200" data-testid="add-agent-button">
                        <UserPlus className="mr-2 h-4 w-4" />
                        Add Agent
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="border-0 shadow-2xl">
                      <DialogHeader>
                        <DialogTitle className="text-2xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Add New Agent</DialogTitle>
                        <DialogDescription>Create a new agent account</DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleAddAgent} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="name" className="text-slate-700 font-medium">Name</Label>
                          <Input
                            id="name"
                            value={agentForm.name}
                            onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })}
                            required
                            data-testid="agent-name-input"
                            className="border-slate-300 focus:border-blue-500 focus:ring-blue-500 transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="email" className="text-slate-700 font-medium">Email</Label>
                          <Input
                            id="email"
                            type="email"
                            value={agentForm.email}
                            onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })}
                            required
                            data-testid="agent-email-input"
                            className="border-slate-300 focus:border-blue-500 focus:ring-blue-500 transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="mobile" className="text-slate-700 font-medium">Mobile Number</Label>
                          <Input
                            id="mobile"
                            placeholder="+1234567890"
                            value={agentForm.mobile}
                            onChange={(e) => setAgentForm({ ...agentForm, mobile: e.target.value })}
                            required
                            data-testid="agent-mobile-input"
                            className="border-slate-300 focus:border-blue-500 focus:ring-blue-500 transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="password" className="text-slate-700 font-medium">Password</Label>
                          <Input
                            id="password"
                            type="password"
                            value={agentForm.password}
                            onChange={(e) => setAgentForm({ ...agentForm, password: e.target.value })}
                            required
                            data-testid="agent-password-input"
                            className="border-slate-300 focus:border-blue-500 focus:ring-blue-500 transition-all"
                          />
                        </div>
                        <Button type="submit" className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg" data-testid="submit-agent-button">
                          Create Agent
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {agents.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Users className="h-10 w-10 text-blue-500" />
                    </div>
                    <p className="text-slate-600 font-medium">No agents yet</p>
                    <p className="text-slate-500 text-sm mt-1">Add your first agent to get started</p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-slate-200">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50">
                          <TableHead className="font-semibold">Name</TableHead>
                          <TableHead className="font-semibold">Email</TableHead>
                          <TableHead className="font-semibold">Mobile</TableHead>
                          <TableHead className="font-semibold">Created At</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {agents.map((agent, index) => (
                          <TableRow key={agent.id} className="hover:bg-blue-50 transition-colors" style={{ animationDelay: `${index * 50}ms` }}>
                            <TableCell className="font-medium">{agent.name}</TableCell>
                            <TableCell>{agent.email}</TableCell>
                            <TableCell>{agent.mobile}</TableCell>
                            <TableCell>{new Date(agent.created_at).toLocaleDateString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Upload CSV Tab */}
          <TabsContent value="upload" className="space-y-4">
            <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-xl text-slate-800">Upload CSV File</CardTitle>
                <CardDescription>
                  Upload a CSV/XLSX file with FirstName, Phone, and Notes columns. Data will be distributed equally among all agents.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border-2 border-dashed border-blue-300 rounded-xl p-12 text-center hover:border-blue-500 hover:bg-blue-50 transition-all duration-200 bg-gradient-to-br from-blue-50/50 to-indigo-50/50">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                    <Upload className="h-8 w-8 text-white" />
                  </div>
                  <Label htmlFor="file-upload" className="cursor-pointer block">
                    <span className="text-blue-600 hover:text-blue-700 font-semibold text-lg">
                      Click to upload
                    </span>
                    <p className="text-slate-600 mt-1">or drag and drop</p>
                  </Label>
                  <p className="text-xs text-slate-500 mt-3">CSV, XLSX, or XLS files only</p>
                  <Input
                    id="file-upload"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={(e) => setSelectedFile(e.target.files[0])}
                    className="hidden"
                    data-testid="file-upload-input"
                  />
                </div>
                {selectedFile && (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-4 animate-fadeIn">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500 rounded-lg">
                        <CheckCircle2 className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">File selected</p>
                        <p className="text-sm text-slate-600">{selectedFile.name}</p>
                      </div>
                    </div>
                  </div>
                )}
                <Button
                  onClick={handleFileUpload}
                  disabled={!selectedFile || uploadLoading}
                  className="w-full h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50"
                  data-testid="upload-csv-button"
                >
                  {uploadLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Uploading...
                    </div>
                  ) : (
                    'Upload and Distribute'
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Distributions Tab */}
          <TabsContent value="distributions" className="space-y-4">
            <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-xl text-slate-800">Distributed Lists</CardTitle>
                <CardDescription>View how data is distributed among agents</CardDescription>
              </CardHeader>
              <CardContent>
                {distributions.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <List className="h-10 w-10 text-blue-500" />
                    </div>
                    <p className="text-slate-600 font-medium">No distributions yet</p>
                    <p className="text-slate-500 text-sm mt-1">Upload a CSV file to get started</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {Object.entries(groupedDistributions).map(([agentId, data], index) => (
                      <div 
                        key={agentId} 
                        className="border-2 border-slate-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-lg transition-all duration-200 bg-gradient-to-br from-white to-slate-50"
                        style={{ animationDelay: `${index * 100}ms` }}
                      >
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                              <Users className="h-6 w-6 text-white" />
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-800">{data.agent_name}</h3>
                              <p className="text-sm text-slate-600">{data.agent_email}</p>
                            </div>
                          </div>
                          <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
                            {data.items.length} records
                          </div>
                        </div>
                        <div className="overflow-hidden rounded-lg border border-slate-200">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-slate-50">
                                <TableHead className="font-semibold">First Name</TableHead>
                                <TableHead className="font-semibold">Phone</TableHead>
                                <TableHead className="font-semibold">Notes</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {data.items.slice(0, 5).map((item) => (
                                <TableRow key={item.id} className="hover:bg-blue-50 transition-colors">
                                  <TableCell className="font-medium">{item.first_name}</TableCell>
                                  <TableCell>{item.phone}</TableCell>
                                  <TableCell>{item.notes || '-'}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                        {data.items.length > 5 && (
                          <p className="text-sm text-slate-500 mt-3 text-center font-medium">
                            ... and {data.items.length - 5} more records
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
