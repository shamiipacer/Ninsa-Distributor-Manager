import { useState, useEffect } from "react"
import { useLocation } from "wouter"
import { useListDistributors, useCreatePayment, useGetDistributorBalance, useListInvoices } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Loader2, Save } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

export default function NewPayment() {
  const [, setLocation] = useLocation()

  const urlParams = new URLSearchParams(window.location.search)
  const distId = urlParams.get("distributorId")
  const preInvoiceId = urlParams.get("invoiceId")

  const { data: distributors } = useListDistributors({ status: "active" } as any)
  const createMutation = useCreatePayment()

  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [distributorId, setDistributorId] = useState(distId || "")
  const [invoiceId, setInvoiceId] = useState(preInvoiceId || "")
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState<"cash" | "bank" | "jazzcash" | "easypaisa">("cash")
  const [referenceNumber, setReferenceNumber] = useState("")
  const [remarks, setRemarks] = useState("")

  const { data: distBalance } = useGetDistributorBalance(Number(distributorId), {
    query: { enabled: !!distributorId },
  })

  const { data: invoices } = useListInvoices(
    distributorId
      ? { distributorId: Number(distributorId), status: undefined }
      : undefined,
    { query: { enabled: !!distributorId } }
  )

  // Filter to invoices that still have balance due (not fully paid)
  const unpaidInvoices = invoices?.filter(inv => (inv.remainingAmount ?? inv.totalAmount) > 0.01) ?? []

  // Auto-fill amount from selected invoice's remaining balance
  const selectedInvoice = invoices?.find(inv => String(inv.id) === invoiceId)
  useEffect(() => {
    if (selectedInvoice && !amount) {
      setAmount(String(Math.round(selectedInvoice.remainingAmount ?? selectedInvoice.totalAmount)))
    }
  }, [selectedInvoice])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!distributorId) return alert("Select a distributor")
    if (!amount || Number(amount) <= 0) return alert("Enter a valid amount")
    if (method !== "cash" && !referenceNumber) return alert("Reference number is required for non-cash payments")

    createMutation.mutate(
      {
        data: {
          date,
          distributorId: Number(distributorId),
          invoiceId: invoiceId ? Number(invoiceId) : null,
          amount: Number(amount),
          method,
          referenceNumber: referenceNumber || null,
          remarks: remarks || null,
        },
      },
      {
        onSuccess: () => {
          if (invoiceId) {
            setLocation(`/invoices/${invoiceId}`)
          } else {
            setLocation("/payments")
          }
        },
      }
    )
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h2 className="text-3xl font-bold tracking-tight">Add Payment</h2>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="border-none shadow-sm">
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-lg">Payment Receipt Details</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-5">
            {/* Distributor */}
            <div className="space-y-2">
              <Label>Distributor *</Label>
              <Select
                value={distributorId}
                onChange={(e) => {
                  setDistributorId(e.target.value)
                  setInvoiceId("")
                  setAmount("")
                }}
                required
              >
                <option value="">Select Distributor...</option>
                {distributors?.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.city})</option>
                ))}
              </Select>
              {distBalance && (
                <p className="text-sm mt-1 font-medium text-rose-600">
                  Current Outstanding: {formatCurrency(distBalance.balance)}
                </p>
              )}
            </div>

            {/* Invoice (optional but encouraged) */}
            {distributorId && (
              <div className="space-y-2">
                <Label>Invoice (Optional)</Label>
                <Select
                  value={invoiceId}
                  onChange={(e) => {
                    setInvoiceId(e.target.value)
                    setAmount("")
                  }}
                >
                  <option value="">— General payment (not linked to invoice) —</option>
                  {unpaidInvoices.map(inv => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} — {formatCurrency(inv.remainingAmount ?? inv.totalAmount)} remaining ({inv.status})
                    </option>
                  ))}
                </Select>
                {selectedInvoice && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Invoice Total</span>
                      <span className="font-medium">{formatCurrency(selectedInvoice.totalAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Already Paid</span>
                      <span className="font-medium text-emerald-600">{formatCurrency(selectedInvoice.paidAmount ?? 0)}</span>
                    </div>
                    <div className="flex justify-between border-t border-amber-200 pt-1 mt-1">
                      <span className="font-semibold">Remaining Due</span>
                      <span className="font-bold text-rose-600">{formatCurrency(selectedInvoice.remainingAmount ?? selectedInvoice.totalAmount)}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Date + Method */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>Payment Method *</Label>
                <Select value={method} onChange={(e) => setMethod(e.target.value as any)} required>
                  <option value="cash">Cash</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="jazzcash">JazzCash</option>
                  <option value="easypaisa">EasyPaisa</option>
                </Select>
              </div>
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label>Amount Received (Rs) *</Label>
              <Input
                type="number"
                min="1"
                placeholder="e.g. 50000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="text-lg font-bold text-emerald-700"
              />
            </div>

            {/* Reference */}
            <div className="space-y-2">
              <Label>Reference / Trx ID {method !== "cash" && "*"}</Label>
              <Input
                placeholder="Bank receipt # or Trx ID"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                required={method !== "cash"}
              />
            </div>

            {/* Remarks */}
            <div className="space-y-2">
              <Label>Remarks</Label>
              <Input placeholder="Optional notes..." value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            </div>
          </CardContent>
          <CardFooter className="bg-muted/20 border-t py-4 px-6 flex justify-end gap-4 rounded-b-xl">
            <Button type="button" variant="outline" onClick={() => window.history.back()}>Cancel</Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="w-44 bg-emerald-600 hover:bg-emerald-700 text-white shadow-md"
            >
              {createMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Payment
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}
