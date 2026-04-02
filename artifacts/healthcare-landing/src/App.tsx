import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/Landing";
import SetReminder from "@/pages/SetReminder";
import Reminders from "@/pages/Reminders";
import Workout from "@/pages/Workout";
import CabBooking from "@/pages/CabBooking";
import ReminderAlert from "@/components/ReminderAlert";
import WakeWordListener from "@/components/WakeWordListener";
import { ReminderProvider } from "@/context/ReminderContext";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/set-reminder" component={SetReminder} />
      <Route path="/reminders" component={Reminders} />
      <Route path="/workout" component={Workout} />
      <Route path="/cab-booking" component={CabBooking} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ReminderProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <ReminderAlert />
          <WakeWordListener />
          <Toaster />
        </ReminderProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
