import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { LogOut, List, Activity, UserCircle2, Phone, FileText, Calendar } from 'lucide-react';

const AgentDashboard = ({ user, onLogout }) => {
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyDistributions();
  }, []);

  const fetchMyDistributions = async () => {
    try {
      const response = await axios.get('/distributions/my-lists');
      setDistributions(response.data);
    } catch (error) {
      toast.error('Failed to fetch your lists');
    } finally {
      setLoading(false);
    }
  };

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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50" data-testid="agent-dashboard">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-slate-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                <UserCircle2 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Agent Dashboard</h1>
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
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-indigo-600 border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <CardHeader className="pb-3 relative z-10">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-medium text-white/90">My Assigned Lists</CardTitle>
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <List className="h-5 w-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <p className="text-5xl font-bold mb-2">{distributions.length}</p>
              <p className="text-blue-100 text-sm flex items-center gap-1">
                <Activity className="h-3 w-3" />
                Total contacts assigned
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <CardHeader className="pb-3 relative z-10">
              <CardTitle className="text-lg font-medium text-white/90">Status</CardTitle>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                <p className="text-2xl font-bold">Active</p>
              </div>
              <p className="text-emerald-100 text-sm">Ready to work</p>
            </CardContent>
          </Card>
        </div>

        {/* Lists */}
        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg">
                <FileText className="h-5 w-5 text-white" />
              </div>
              <CardTitle className="text-xl text-slate-800">My Contact Lists</CardTitle>
            </div>
            <CardDescription>Your assigned contacts and leads</CardDescription>
          </CardHeader>
          <CardContent>
            {distributions.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <List className="h-10 w-10 text-blue-500" />
                </div>
                <p className="text-slate-600 font-medium">No lists assigned yet</p>
                <p className="text-slate-500 text-sm mt-1">Check back later for new assignments</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border-2 border-slate-200">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gradient-to-r from-slate-50 to-blue-50">
                      <TableHead className="font-bold text-slate-700">
                        <div className="flex items-center gap-2">
                          <UserCircle2 className="h-4 w-4" />
                          First Name
                        </div>
                      </TableHead>
                      <TableHead className="font-bold text-slate-700">
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4" />
                          Phone
                        </div>
                      </TableHead>
                      <TableHead className="font-bold text-slate-700">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          Notes
                        </div>
                      </TableHead>
                      <TableHead className="font-bold text-slate-700">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          Assigned Date
                        </div>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {distributions.map((item, index) => (
                      <TableRow 
                        key={item.id} 
                        className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <TableCell className="font-semibold text-slate-800">{item.first_name}</TableCell>
                        <TableCell className="text-slate-700">{item.phone}</TableCell>
                        <TableCell className="text-slate-600">
                          {item.notes ? (
                            <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-1 rounded-md text-xs">
                              {item.notes}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {new Date(item.uploaded_at).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AgentDashboard;
