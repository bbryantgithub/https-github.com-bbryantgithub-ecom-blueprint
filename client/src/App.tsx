import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Login from "@/pages/login";
import Admin from "@/pages/admin";
import ClientPortal from "@/pages/client";
import ShopifySetup from "@/pages/shopify-setup";
import BillingDashboard from "@/pages/billing";
import SectorInsights from "@/pages/sector-insights";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/admin" component={Admin} />
      <Route path="/admin/billing" component={BillingDashboard} />
      <Route path="/admin/sector-insights" component={SectorInsights} />
      <Route path="/client" component={ClientPortal} />
      <Route path="/shopify-setup" component={ShopifySetup} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
