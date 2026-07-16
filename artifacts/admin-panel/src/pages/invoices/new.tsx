import { useState, useEffect } from "react"
import { useLocation } from "wouter"
import { useListDistributors, useListBranches, useListProducts, useCreateInvoice } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { formatCurrency } from "@/lib/utils"
import { ArrowLeft, Loader2, Save } from "lucide-react"

export default function NewInvoice() {
  const [, setLocation] = useLocation()
  
  // Using query params could be parsed to pre-select distributor
  const urlParams = new URLSearchParams(window.location.search)
  const distId = urlParams.get('distributorId')

  const { data: distributors } = useListDistributors({ query: { queryKey: ['distributors'] }, request: { params: { status: 'active' } } as any })
  const { data: branches } = useListBranches()
  const { data: products } = useListProducts()

  const createMutation = useCreateInvoice()

  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [distributorId, setDistributorId] = useState(distId || "")
  const [branchId, setBranchId] = useState("")
  const [remarks, setRemarks] = useState("")

  const [qty10s, setQty10s] = useState(0)
  const [qty50s, setQty50s] = useState(0)
  const [qtyHalfKg, setQtyHalfKg] = useState(0)
  const [qty1Kg, setQty1Kg] = useState(0)

  const p10s = products?.find(p => p.name.includes('10s') || p.unit === '10s')
  const p50s = products?.find(p => p.name.includes('50s') || p.unit === '50s')
  const pHalfKg = products?.find(p => p.name.includes('Half') || p.unit === '500g')
  const p1Kg = products?.find(p => p.name.includes('1 KG') || p.unit === '1kg')

  const totalAmount = 
    (qty10s * (p10s?.price || 0)) + 
    (qty50s * (p50s?.price || 0)) + 
    (qtyHalfKg * (pHalfKg?.price || 0)) + 
    (qty1Kg * (p1Kg?.price || 0))

  const totalPackets = qty10s + qty50s + qtyHalfKg + qty1Kg

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!distributorId || !branchId) return alert("Select Distributor and Branch")
    if (totalPackets === 0) return alert("Enter at least one product quantity")

    createMutation.mutate({
      data: {
        date,
        distributorId: Number(distributorId),
        branchId: Number(branchId),
        qty10s,
        qty50s,
        qtyHalfKg,
        qty1Kg,
        price10s: p10s?.price,
        price50s: p50s?.price,
        priceHalfKg: pHalfKg?.price,
        price1Kg: p1Kg?.price,
        remarks: remarks || null
      }
    }, {
      onSuccess: () => {
        setLocation("/invoices")
      }
    })
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h2 className="text-3xl font-bold tracking-tight">Create Invoice</h2>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="border-none shadow-sm mb-6">
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-lg">Invoice Details</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Distributor *</Label>
              <Select
  id="distributor"
  name="distributor"
  value={distributorId} onChange={(e) => setDistributorId(e.target.value)} required>
                <option value="">Select Distributor...</option>
                {distributors?.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.city})</option>
                ))}
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Branch *</Label>
              <Select
  id="branch"
  name="branch"
  value={branchId} onChange={(e) => setBranchId(e.target.value)} required>
                <option value="">Select Branch...</option>
                {branches?.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Invoice Date *</Label>
              <Input
id="date"
name="date"
type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Remarks</Label>
              <Input
id="remarks"
name="remarks"
placeholder="Optional notes..." value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm mb-6">
          <CardHeader className="border-b pb-4 bg-muted/20">
            <CardTitle className="text-lg">Products & Quantities</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full">
              <thead className="bg-muted/30 border-b">
                <tr>
                  <th className="text-left py-3 px-6 font-medium text-sm text-muted-foreground">Product</th>
                  <th className="text-right py-3 px-6 font-medium text-sm text-muted-foreground w-40">Unit Price</th>
                  <th className="text-right py-3 px-6 font-medium text-sm text-muted-foreground w-40">Quantity (Pkts)</th>
                  <th className="text-right py-3 px-6 font-medium text-sm text-muted-foreground w-48">Total</th>
                </tr>
              </thead>
              <tbody className="[&>tr]:border-b last:[&>tr]:border-0">
                <tr>
                  <td className="py-4 px-6 font-medium">10s Washing Powder</td>
                  <td className="text-right py-4 px-6 text-muted-foreground">{p10s ? formatCurrency(p10s.price) : 'N/A'}</td>
                  <td className="py-4 px-6">
                    <Input
  id="qty10s"
  name="qty10s"
  type="number"
  min="0"
  value={qty10s || ""}
  onChange={(e) => setQty10s(Number(e.target.value) || 0)}
  className="text-right w-full h-9"
/>
                  </td>
                  <td className="text-right py-4 px-6 font-medium text-slate-700">{formatCurrency(qty10s * (p10s?.price || 0))}</td>
                </tr>
                <tr>
                  <td className="py-4 px-6 font-medium">50s Washing Powder</td>
                  <td className="text-right py-4 px-6 text-muted-foreground">{p50s ? formatCurrency(p50s.price) : 'N/A'}</td>
                  <td className="py-4 px-6">
                    <Input
  id="qty50s"
  name="qty50s"
  type="number"
  min="0"
  value={qty50s || ""}
  onChange={(e) => setQty50s(Number(e.target.value) || 0)}
  className="text-right w-full h-9"
/>
                  </td>
                  <td className="text-right py-4 px-6 font-medium text-slate-700">{formatCurrency(qty50s * (p50s?.price || 0))}</td>
                </tr>
                <tr>
                  <td className="py-4 px-6 font-medium">Half KG Washing Powder</td>
                  <td className="text-right py-4 px-6 text-muted-foreground">{pHalfKg ? formatCurrency(pHalfKg.price) : 'N/A'}</td>
                  <td className="py-4 px-6">
                    <Input
  id="qtyHalfKg"
  name="qtyHalfKg"
  type="number"
  min="0"
  value={qtyHalfKg || ""}
  onChange={(e) => setQtyHalfKg(Number(e.target.value) || 0)}
  className="text-right w-full h-9"
/>
                  </td>
                  <td className="text-right py-4 px-6 font-medium text-slate-700">{formatCurrency(qtyHalfKg * (pHalfKg?.price || 0))}</td>
                </tr>
                <tr>
                  <td className="py-4 px-6 font-medium">1 KG Washing Powder</td>
                  <td className="text-right py-4 px-6 text-muted-foreground">{p1Kg ? formatCurrency(p1Kg.price) : 'N/A'}</td>
                  <td className="py-4 px-6">
                    <Input
  id="qty1Kg"
  name="qty1Kg"
  type="number"
  min="0"
  value={qty1Kg || ""}
  onChange={(e) => setQty1Kg(Number(e.target.value) || 0)}
  className="text-right w-full h-9"
/>
                  </td>
                  <td className="text-right py-4 px-6 font-medium text-slate-700">{formatCurrency(qty1Kg * (p1Kg?.price || 0))}</td>
                </tr>
              </tbody>
            </table>
          </CardContent>
          <CardFooter className="bg-primary/5 border-t py-4 px-6 flex justify-between items-center rounded-b-xl">
            <div className="text-sm font-medium text-primary">Total Packets: <span className="text-lg ml-1">{totalPackets}</span></div>
            <div className="text-sm font-medium text-primary flex items-center">
              Grand Total: <span className="text-2xl font-bold ml-3 text-slate-900 dark:text-white">{formatCurrency(totalAmount)}</span>
            </div>
          </CardFooter>
        </Card>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>Cancel</Button>
          <Button type="submit" disabled={createMutation.isPending || totalPackets === 0} className="w-40 shadow-md">
            {createMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save Invoice
          </Button>
        </div>
      </form>
    </div>
  )
}
