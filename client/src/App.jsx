import { Navigate, Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses';
import Login from './pages/Login';
import PartnerPayments from './pages/PartnerPayments';
import Products from './pages/Products';
import SourcingShipping from './pages/SourcingShipping';
import Signup from './pages/Signup';
import TestingLab from './pages/TestingLab';
import Migration from './pages/Migration';

function isAuthenticated() {
  return Boolean(localStorage.getItem('token'));
}

function ProtectedRoute({ children }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function PublicRoute({ children }) {
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/products"
        element={
          <ProtectedRoute>
            <Products />
          </ProtectedRoute>
        }
      />
      <Route
        path="/expenses"
        element={
          <ProtectedRoute>
            <Expenses />
          </ProtectedRoute>
        }
      />
      <Route
        path="/partner-payments"
        element={
          <ProtectedRoute>
            <PartnerPayments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/sourcing-shipping"
        element={
          <ProtectedRoute>
            <SourcingShipping />
          </ProtectedRoute>
        }
      />
      <Route
        path="/testing-lab"
        element={
          <ProtectedRoute>
            <TestingLab />
          </ProtectedRoute>
        }
      />
      <Route
        path="/migration"
        element={
          <ProtectedRoute>
            <Migration />
          </ProtectedRoute>
        }
      />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicRoute>
            <Signup />
          </PublicRoute>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
