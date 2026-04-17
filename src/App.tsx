import { Routes, Route } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import { PasscodeGate } from "./components/PasscodeGate";
import { Sidebar } from "./components/Sidebar";
import { Dashboard } from "./pages/Dashboard";
import { Kanban } from "./pages/Kanban";
import { Queue } from "./pages/Queue";
import { AllContacts } from "./pages/AllContacts";
import { ContactDetail } from "./pages/ContactDetail";
import { Settings } from "./pages/Settings";
import { Today } from "./pages/Today";
import { Plan } from "./pages/Plan";

export default function App() {
  const { authed } = useAuth();
  if (!authed) return <PasscodeGate />;

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/today" element={<Today />} />
            <Route path="/plan" element={<Plan />} />
            <Route path="/kanban" element={<Kanban />} />
            <Route path="/queue/:key" element={<Queue />} />
            <Route path="/contacts" element={<AllContacts />} />
            <Route path="/contact/:id" element={<ContactDetail />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
