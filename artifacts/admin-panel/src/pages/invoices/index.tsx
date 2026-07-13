import { useState } from "react"
import { useLocation } from "wouter"
import { useListInvoices, useListBranches, useListDistributors } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Search, Plus, Printer, FileText } from "lucide-react"

export default function InvoicesList() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [branchFilter, setBranchFilter] = useState<string>("")
  const [, setLocation] = useLocation()

  const { data: branches } = useListBranches()
  
  const { data: invoices } = useListInvoices({
    query: {
      queryKey: ["invoices", search, statusFilter, branchFilter],
    },
    request: {
      // @ts-ignore
      params: { 
        search, 
        status: statusFilter || undefined,
        branchId: branchFilter ? Number(branchFilter) : undefined
      }
    }
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-3xl font-bold tracking-tight">Invoices</h2>
        <Button onClick={() => setLocation("/invoices/new")}>
          <Plus className="mr-2 h-4 w-4" /> Create Invoice
        </Button>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search invoice number or distributor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex gap-4">
              <Select 
                value={statusFilter} 
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full sm:w-40"
              >
                <option value="">All Statuses</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
                <option value="pending">Pending</option>
              </Select>
              <Select 
                value={branchFilter} 
                onChange={(e) => setBranchFilter(e.target.value)}
                className="w-full sm:w-40"
              >
                <option value="">All Branches</option>
                {branches?.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="pl-6">Invoice #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Distributor</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead className="text-right">Items (Pkts)</TableHead>
                <TableHead className="text-right">Total Amount</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices?.map((inv) => (
                <TableRow key={inv.id} className="group">
                  <TableCell className="pl-6 font-medium text-primary">
                    {inv.invoiceNumber}
                  </TableCell>
                  <TableCell>{formatDate(inv.date)}</TableCell>
                  <TableCell>
                    <div className="font-medium">{inv.distributorName}</div>
                  </TableCell>
                  <TableCell>{inv.branchName}</TableCell>
                  <TableCell className="text-right">
                    {inv.totalPackets} <span className="text-xs text-muted-foreground block">(10s: {inv.qty10s}, 50s: {inv.qty50s})</span>
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    {formatCurrency(inv.totalAmount)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={inv.status === 'paid' ? 'success' : inv.status === 'partial' ? 'warning' : 'destructive'} className="capitalize">
                      {inv.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600">
                        <FileText className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600">
                        <Printer className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!invoices?.length && (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                    No invoices found.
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
