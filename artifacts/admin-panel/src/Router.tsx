import { Switch, Route, Redirect } from "wouter"
import { AdminLayout } from "./components/layout/AdminLayout"

import Login from "./pages/auth/Login"
import Dashboard from "./pages/dashboard"
import DistributorsList from "./pages/distributors"
import DistributorDetail from "./pages/distributors/detail"
import NewDistributor from "./pages/distributors/new"
import InvoicesList from "./pages/invoices"
import InvoiceDetail from "./pages/invoices/detail"
import NewInvoice from "./pages/invoices/new"
import PaymentsList from "./pages/payments"
import NewPayment from "./pages/payments/new"
import Reports from "./pages/reports"
import Branches from "./pages/branches"
import Products from "./pages/products"
import Notifications from "./pages/notifications"
import Settings from "./pages/settings"

export function AppRouter() {
  return (
    <Switch>
      <Route path="/login" component={Login} />

      {/* Protected Routes wrapped in AdminLayout */}
      <Route path="/dashboard"><AdminLayout><Dashboard /></AdminLayout></Route>

      <Route path="/distributors"><AdminLayout><DistributorsList /></AdminLayout></Route>
      <Route path="/distributors/new"><AdminLayout><NewDistributor /></AdminLayout></Route>
      <Route path="/distributors/:id"><AdminLayout><DistributorDetail /></AdminLayout></Route>

      {/* Invoices — more-specific routes first */}
      <Route path="/invoices/new"><AdminLayout><NewInvoice /></AdminLayout></Route>
      <Route path="/invoices/:id"><AdminLayout><InvoiceDetail /></AdminLayout></Route>
      <Route path="/invoices"><AdminLayout><InvoicesList /></AdminLayout></Route>

      <Route path="/payments/new"><AdminLayout><NewPayment /></AdminLayout></Route>
      <Route path="/payments"><AdminLayout><PaymentsList /></AdminLayout></Route>

      <Route path="/reports"><AdminLayout><Reports /></AdminLayout></Route>
      <Route path="/branches"><AdminLayout><Branches /></AdminLayout></Route>
      <Route path="/products"><AdminLayout><Products /></AdminLayout></Route>
      <Route path="/notifications"><AdminLayout><Notifications /></AdminLayout></Route>
      <Route path="/settings"><AdminLayout><Settings /></AdminLayout></Route>

      {/* Root redirect */}
      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>

      {/* 404 */}
      <Route>
        <div className="flex h-screen items-center justify-center bg-gray-50">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900">404</h1>
            <p className="mt-2 text-gray-600">Page not found</p>
          </div>
        </div>
      </Route>
    </Switch>
  )
}
