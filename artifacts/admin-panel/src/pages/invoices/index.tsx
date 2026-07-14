import { useState } from "react"
import { useLocation } from "wouter"
import { useListInvoices, useListBranches } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Search, Plus } from "lucide-react"

const STATUS_BADGES = {
  paid: { variant: "success" as const, label: "Paid" },
  partial: { variant: "warning" as const, label: "Partial Paid" },
  pending: { variant: "destructive" as const, label: "Pending" },
}

export default function InvoicesList() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [branchFilter, setBranchFilter] = useState<string>("")
  const [, setLocation] = useLocation()

  const { data: branches } = useListBranches()
  const { data: invoices } = useListInvoices({
    search: search || undefined,
    status: (statusFilter || undefined) as any,
    branchId: branchFilter ? Number(branchFilter) : undefined,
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
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full sm:w-44">
                <option value="">All Statuses</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial Paid</option>
                <option value="pending">Pending</option>
              </Select>
              <Select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="w-full sm:w-40">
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
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right text-emerald-600">Paid</TableHead>
                <TableHead className="text-right text-rose-500">Remaining</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices?.map((inv) => {
                const cfg = STATUS_BADGES[inv.status] ?? STATUS_BADGES.pending
                const paid = inv.paidAmount ?? 0
                const remaining = inv.remainingAmount ?? inv.totalAmount
                return (
                  <TableRow
                    key={inv.id}
                    className="cursor-pointer hover:bg-muted/40 transition-colors"
                    onClick={() => setLocation(`/invoices/${inv.id}`)}
                  >
                    <TableCell className="pl-6 font-semibold text-primary">
                      {inv.invoiceNumber}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(inv.date)}</TableCell>
                    <TableCell className="font-medium">{inv.distributorName}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{inv.branchName}</TableCell>
                    <TableCell className="text-right font-bold">{formatCurrency(inv.totalAmount)}</TableCell>
                    <TableCell className="text-right font-medium text-emerald-600">{formatCurrency(paid)}</TableCell>
                    <TableCell className={`text-right font-medium ${remaining > 0 ? "text-rose-500" : "text-emerald-600"}`}>
                      {formatCurrency(remaining)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={cfg.variant}>{cfg.label}</Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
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
