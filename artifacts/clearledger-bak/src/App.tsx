import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import Transactions from "@/pages/transactions";
import Debts from "@/pages/debts";
import Claims from "@/pages/claims";
import People from "@/pages/people";
import Settings from "@/pages/settings";
import Balance from "@/pages/balance";
import Notes from "@/pages/notes";
import Expenses from "@/pages/expenses";
import Mehr from "@/pages/mehr";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/ausgaben" component={Expenses} />
      <Route path="/balance" component={Balance} />
      <Route path="/transactions" component={Transactions} />
      <Route path="/debts" component={Debts} />
      <Route path="/claims" component={Claims} />
      <Route path="/people" component={People} />
      <Route path="/settings" component={Settings} />
      <Route path="/notes" component={Notes} />
      <Route path="/mehr" component={Mehr} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
