import { Navigate, Outlet, Route, Routes } from "react-router-dom";

// Navbars
import PublicNavbar from "./components/PublicNavbar";
import AppNavbar from "./components/AppNavbar";

// Public pages
import Landing from "./pages/public/Landing";
import Login from "./pages/public/Login";
import Register from "./pages/public/Register";

// User pages
import UserDashboard from "./pages/user/UserDashboard";
import Accounts from "./pages/user/Accounts";
import AddMoney from "./pages/user/AddMoney";
import Transfer from "./pages/user/Transfer";
import Transactions from "./pages/user/Transactions";

// Admin pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import DepositRequests from "./pages/admin/DepositRequests";

const PublicLayout = () => (
  <>
    <PublicNavbar />
    <main id="main-content" className="app-main" tabIndex={-1}>
      <Outlet />
    </main>
  </>
);

const AppLayout = () => (
  <>
    <AppNavbar />
    <main id="main-content" className="app-main" tabIndex={-1}>
      <Outlet />
    </main>
  </>
);

const App = () => {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* User routes */}
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<UserDashboard />} />
        <Route path="/accounts" element={<Accounts />} />
        <Route path="/add-money" element={<AddMoney />} />
        <Route path="/transfer" element={<Transfer />} />
        <Route path="/transactions" element={<Transactions />} />

        {/* Admin routes */}
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/deposits" element={<DepositRequests />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
