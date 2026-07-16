import { useState } from "react"
import { useLocation, useParams } from "wouter"
import {
  useGetInvoice, useUpdateInvoice, useDeleteInvoice,
  useListPayments,
} from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatCurrency, formatDate } from "@/lib/utils"
import {
  ArrowLeft, Printer, Trash2, Edit2, CheckCircle, Clock, AlertCircle,
  Package, CreditCard, Banknote, Smartphone,
} from "lucide-react"

const STATUS_CONFIG = {
  paid: { label: "Paid", variant: "success" as const, icon: CheckCircle },
  partial: { label: "Partial Paid", variant: "warning" as const, icon: Clock },
  pending: { label: "Pending", variant: "destructive" as const, icon: AlertCircle },
}

const METHOD_ICONS: Record<string, React.FC<any>> = {
  cash: Banknote,
  bank: CreditCard,
  jazzcash: Smartphone,
  easypaisa: Smartphone,
}

function formatRs(n: number) {
  return `Rs. ${Math.round(n).toLocaleString("en-PK")}`
}

export default function InvoiceDetail() {
  const { id } = useParams<{ id: string }>()
  const invoiceId = Number(id)
  const [, setLocation] = useLocation()
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [statusChanging, setStatusChanging] = useState(false)

  const { data: invoice, isLoading, refetch } = useGetInvoice(invoiceId)
  const { data: payments } = useListPayments({ invoiceId } as any)
  console.log("Invoice ID:", invoiceId);
console.log("Invoice:", invoice);
console.log("Payments:", payments);
  const updateMutation = useUpdateInvoice()
  const deleteMutation = useDeleteInvoice()

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <p className="text-lg">Invoice not found.</p>
        <Button variant="link" onClick={() => setLocation("/invoices")}>Back to invoices</Button>
      </div>
    )
  }

  const cfg = STATUS_CONFIG[invoice.status]
  const StatusIcon = cfg.icon
  const paidAmount = invoice.paidAmount ?? 0
  const remainingAmount = invoice.remainingAmount ?? invoice.totalAmount

  const handleStatusChange = async (newStatus: string) => {
    setStatusChanging(true)
    try {
      await updateMutation.mutateAsync({ id: invoiceId, data: { status: newStatus as any } })
      refetch()
    } finally {
      setStatusChanging(false)
    }
  }

  const handleDelete = async () => {
    await deleteMutation.mutateAsync({ id: invoiceId })
    setLocation("/invoices")
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => setLocation("/invoices")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{invoice.invoiceNumber}</h2>
            <p className="text-sm text-muted-foreground">{formatDate(invoice.date)}</p>
          </div>
          <Badge variant={cfg.variant} className="capitalize flex items-center gap-1.5">
            <StatusIcon className="h-3.5 w-3.5" />
            {cfg.label}
          </Badge>
        </div>
        <div className="flex gap-2">
          <Select
            value={invoice.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="w-44"
            disabled={statusChanging}
          >
            <option value="pending">Pending</option>
            <option value="partial">Partial Paid</option>
            <option value="paid">Paid</option>
          </Select>
          <Button variant="outline" onClick={handlePrint} className="gap-1.5">
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button
            variant="outline"
            onClick={() => setLocation(`/invoices/edit/${invoiceId}`)}
            className="gap-1.5"
          >
            <Edit2 className="h-4 w-4" /> Edit
          </Button>
          {!showDeleteConfirm ? (
            <Button
              variant="outline"
              className="gap-1.5 text-destructive hover:bg-destructive hover:text-white border-destructive/40"
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          ) : (
            <div className="flex gap-2 items-center">
              <span className="text-sm text-destructive font-medium">Confirm delete?</span>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? "Deleting…" : "Yes, Delete"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-none shadow-sm bg-slate-900 text-white">
          <CardContent className="pt-5 pb-4">
            <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Invoice Total</p>
            <p className="text-2xl font-bold">{formatRs(invoice.totalAmount)}</p>
            <p className="text-xs text-slate-400 mt-1">{invoice.totalPackets} packets</p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-emerald-600 text-white">
          <CardContent className="pt-5 pb-4">
            <p className="text-xs text-emerald-200 uppercase tracking-wide mb-1">Amount Paid</p>
            <p className="text-2xl font-bold">{formatRs(paidAmount)}</p>
            <p className="text-xs text-emerald-200 mt-1">
              {invoice.totalAmount > 0 ? Math.round((paidAmount / invoice.totalAmount) * 100) : 0}% of total
            </p>
          </CardContent>
        </Card>
        <Card className={`border-none shadow-sm text-white ${remainingAmount > 0 ? "bg-rose-500" : "bg-emerald-500"}`}>
          <CardContent className="pt-5 pb-4">
            <p className="text-xs text-white/70 uppercase tracking-wide mb-1">Remaining</p>
            <p className="text-2xl font-bold">{formatRs(remainingAmount)}</p>
            <p className="text-xs text-white/70 mt-1">{remainingAmount === 0 ? "Fully settled" : "Outstanding"}</p>
          </CardContent>
        </Card>
      </div>

      {/* Invoice Info */}
      <Card className="border-none shadow-sm">
        <CardHeader className="border-b pb-4">
          <CardTitle className="text-base font-semibold">Invoice Information</CardTitle>
        </CardHeader>
        <CardContent className="pt-5 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Invoice Number</p>
            <p className="font-semibold text-primary">{invoice.invoiceNumber}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Date</p>
            <p className="font-medium">{formatDate(invoice.date)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Distributor</p>
            <p
              className="font-medium text-primary hover:underline cursor-pointer"
              onClick={() => setLocation(`/distributors/${invoice.distributorId}`)}
            >
              {invoice.distributorName}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Branch</p>
            <p className="font-medium">{invoice.branchName}</p>
          </div>
          {invoice.remarks && (
            <div className="col-span-2 md:col-span-4">
              <p className="text-xs text-muted-foreground mb-1">Remarks</p>
              <p className="text-sm bg-muted/40 rounded-lg px-3 py-2 text-muted-foreground">{invoice.remarks}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Products */}
      <Card className="border-none shadow-sm">
        <CardHeader className="border-b pb-4">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" /> Products
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="pl-6">Product</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-right">Quantity</TableHead>
                <TableHead className="text-right pr-6">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                { label: "10s Washing Powder", qty: invoice.qty10s, price: invoice.price10s ?? 0 },
                { label: "50s Washing Powder", qty: invoice.qty50s, price: invoice.price50s ?? 0 },
                { label: "Half KG Washing Powder", qty: invoice.qtyHalfKg, price: invoice.priceHalfKg ?? 0 },
                { label: "1 KG Washing Powder", qty: invoice.qty1Kg, price: invoice.price1Kg ?? 0 },
              ]
                .filter(r => r.qty > 0)
                .map(row => (
                  <TableRow key={row.label}>
                    <TableCell className="pl-6 font-medium">{row.label}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{formatCurrency(row.price)}</TableCell>
                    <TableCell className="text-right font-medium">{row.qty}</TableCell>
                    <TableCell className="text-right pr-6 font-bold">{formatCurrency(row.qty * row.price)}</TableCell>
                  </TableRow>
                ))}
              <TableRow className="bg-muted/20 border-t-2">
                <TableCell className="pl-6 font-bold" colSpan={2}>Total</TableCell>
                <TableCell className="text-right font-bold">{invoice.totalPackets} pkts</TableCell>
                <TableCell className="text-right pr-6 font-bold text-primary text-lg">{formatCurrency(invoice.totalAmount)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Payment History */}
      <Card className="border-none shadow-sm">
        <CardHeader className="border-b pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" /> Payment History
            </CardTitle>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-emerald-700 border-emerald-300 hover:bg-emerald-50"
              onClick={() => setLocation(`/payments/new?distributorId=${invoice.distributorId}&invoiceId=${invoice.id}`)}
            >
              + Add Payment
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {!payments?.length ? (
            <div className="py-10 text-center text-muted-foreground text-sm">No payments recorded yet for this invoice.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="pl-6">Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right pr-6">Running Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((pay, index) => {
  console.log("PAYMENT:", pay);

  const MIcon = METHOD_ICONS[pay.method] ?? CreditCard;

  return (
    <TableRow key={`${pay.id}-${index}`}>
                      <TableCell className="pl-6 font-medium">{formatDate(pay.date)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <MIcon className="h-4 w-4 text-muted-foreground" />
                          <span className="capitalize text-sm font-medium">{pay.method}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{pay.referenceNumber || "—"}</TableCell>
                      <TableCell className="text-right font-bold text-emerald-600">+{formatCurrency(pay.amount)}</TableCell>
                      <TableCell className="text-right pr-6 text-muted-foreground font-mono text-sm">
                        {formatCurrency(pay.runningBalance ?? 0)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Print styles */}
      <style>{`
        @media print {
          nav, header, .print\\:hidden { display: none !important; }
          body { background: white; }
        }
      `}</style>
    </div>
  )
}
