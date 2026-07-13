import { useState } from "react"
import { useLocation } from "wouter"
import { useListDistributors, useCreatePayment, useGetDistributorBalance } from "@workspace/api-client-react"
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
  const distId = urlParams.get('distributorId')

  const { data: distributors } = useListDistributors({ query: { queryKey: ['distributors'] }, request: { params: { status: 'active' } } as any })
  
  const createMutation = useCreatePayment()

  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [distributorId, setDistributorId] = useState(distId || "")
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState<"cash"|"bank"|"jazzcash"|"easypaisa">("cash")
  const [referenceNumber, setReferenceNumber] = useState("")
  const [remarks, setRemarks] = useState("")

  const { data: distBalance } = useGetDistributorBalance(Number(distributorId), { 
    query: { enabled: !!distributorId, queryKey: ['distributorBalance', distributorId] } 
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!distributorId) return alert("Select Distributor")
    if (!amount || Number(amount) <= 0) return alert("Enter valid amount")

    createMutation.mutate({
      data: {
        date,
        distributorId: Number(distributorId),
        amount: Number(amount),
        method,
        referenceNumber: referenceNumber || null,
        remarks: remarks || null
      }
    }, {
      onSuccess: () => {
        setLocation("/payments")
      }
    })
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
          <CardContent className="pt-6 space-y-6">
            
            <div className="space-y-2">
              <Label>Distributor *</Label>
              <Select value={distributorId} onChange={(e) => setDistributorId(e.target.value)} required>
                <option value="">Select Distributor...</option>
                {distributors?.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.city})</option>
                ))}
              </Select>
              {distBalance && (
                <p className="text-sm mt-2 font-medium text-rose-600">
                  Current Outstanding Balance: {formatCurrency(distBalance.balance)}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

            <div className="space-y-2">
              <Label>Reference / Trx ID {method !== 'cash' && '*'}</Label>
              <Input 
                placeholder="Bank receipt # or Trx ID" 
                value={referenceNumber} 
                onChange={(e) => setReferenceNumber(e.target.value)} 
                required={method !== 'cash'}
              />
            </div>

            <div className="space-y-2">
              <Label>Remarks</Label>
              <Input placeholder="Optional notes..." value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            </div>

          </CardContent>
          <CardFooter className="bg-muted/20 border-t py-4 px-6 flex justify-end gap-4 rounded-b-xl">
            <Button type="button" variant="outline" onClick={() => window.history.back()}>Cancel</Button>
            <Button type="submit" disabled={createMutation.isPending} className="w-40 bg-emerald-600 hover:bg-emerald-700 text-white shadow-md">
              {createMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Payment
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}
