import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminAuthProvider, useAdminAuth } from "@/contexts/AdminAuthContext";
import NotFound from "@/pages/not-found";

import AdminLogin from "@/pages/admin/login";
import Dashboard from "@/pages/admin/dashboard";
import Users from "@/pages/admin/users";
import UserDetail from "@/pages/admin/user-detail";
import Alerts from "@/pages/admin/alerts";
import Fraud from "@/pages/admin/fraud";
import Geo from "@/pages/admin/geo";
import Audit from "@/pages/admin/audit";

import { useEffect } from "react";

const queryClient = new QueryClient();

// Auth Guard Component
function ProtectedRoute({ component: Component, ...rest }: any) {
  const { isAuthenticated, isLoading } = useAdminAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation("/admin/login");
    }
  }, [isLoading, isAuthenticated, setLocation]);

  if (isLoading) {
    return <div className="h-screen w-screen flex items-center justify-center bg-background"><div className="animate-pulse text-muted-foreground">Loading...</div></div>;
  }

  if (!isAuthenticated) return null;

  return <Component {...rest} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => {
        const [, setLocation] = useLocation();
        useEffect(() => { setLocation("/admin/dashboard") }, []);
        return null;
      }} />
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin/dashboard" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/admin/users" component={() => <ProtectedRoute component={Users} />} />
      <Route path="/admin/users/:userId" component={() => <ProtectedRoute component={UserDetail} />} />
      <Route path="/admin/alerts" component={() => <ProtectedRoute component={Alerts} />} />
      <Route path="/admin/fraud" component={() => <ProtectedRoute component={Fraud} />} />
      <Route path="/admin/geo" component={() => <ProtectedRoute component={Geo} />} />
      <Route path="/admin/audit" component={() => <ProtectedRoute component={Audit} />} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AdminAuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AdminAuthProvider>
    </QueryClientProvider>
  );
}

export default App;
