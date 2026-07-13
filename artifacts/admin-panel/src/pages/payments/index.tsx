import { useState } from "react"
import { useLocation } from "wouter"
import { useListPayments } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Plus, CreditCard, Banknote, Smartphone } from "lucide-react"

export default function PaymentsList() {
  const [methodFilter, setMethodFilter] = useState<string>("")
  const [, setLocation] = useLocation()

  const { data: payments } = useListPayments({
    query: {
      queryKey: ["payments", methodFilter],
    },
    request: {
      // @ts-ignore
      params: { 
        method: methodFilter || undefined
      }
    }
  })

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'cash': return <Banknote className="h-4 w-4 text-emerald-600" />
      case 'bank': return <CreditCard className="h-4 w-4 text-blue-600" />
      case 'jazzcash': 
      case 'easypaisa': return <Smartphone className="h-4 w-4 text-rose-600" />
      default: return <CreditCard className="h-4 w-4" />
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-3xl font-bold tracking-tight">Payments Received</h2>
        <Button onClick={() => setLocation("/payments/new")} className="bg-emerald-600 hover:bg-emerald-700 text-white">
          <Plus className="mr-2 h-4 w-4" /> Add Payment
        </Button>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader className="pb-3 border-b">
          <div className="flex gap-4">
            <Select 
              value={methodFilter} 
              onChange={(e) => setMethodFilter(e.target.value)}
              className="w-full sm:w-48"
            >
              <option value="">All Methods</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank Transfer</option>
              <option value="jazzcash">JazzCash</option>
              <option value="easypaisa">EasyPaisa</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="pl-6">Date</TableHead>
                <TableHead>Distributor</TableHead>
                <TableHead>Payment Method</TableHead>
                <TableHead>Reference / Remarks</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right pr-6">Running Bal.</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments?.map((pay) => (
                <TableRow key={pay.id} className="group">
                  <TableCell className="pl-6 font-medium">
                    {formatDate(pay.date)}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-primary hover:underline cursor-pointer" onClick={() => setLocation(`/distributors/${pay.distributorId}`)}>
                      {pay.distributorName}
                    </div>
                    {pay.branchName && <div className="text-xs text-muted-foreground">{pay.branchName}</div>}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getMethodIcon(pay.method)}
                      <span className="capitalize font-medium text-sm">{pay.method}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">{pay.referenceNumber || '-'}</div>
                    {pay.remarks && <div className="text-xs text-muted-foreground mt-0.5">{pay.remarks}</div>}
                  </TableCell>
                  <TableCell className="text-right font-bold text-emerald-600 text-base">
                    +{formatCurrency(pay.amount)}
                  </TableCell>
                  <TableCell className="text-right pr-6 font-mono text-muted-foreground">
                    {formatCurrency(pay.runningBalance || 0)}
                  </TableCell>
                </TableRow>
              ))}
              {!payments?.length && (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    No payments found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
