import { useRoute, useLocation, Link } from "wouter"
import { useGetDistributor, useGetDistributorBalance, useListInvoices, useListPayments } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { formatCurrency, formatDate } from "@/lib/utils"
import { ArrowLeft, Plus, MapPin, Phone, CreditCard, Building, User, Wallet, FileText, Download } from "lucide-react"

export default function DistributorDetail() {
  const [, params] = useRoute("/distributors/:id")
  const id = Number(params?.id)
  const [, setLocation] = useLocation()

  const { data: dist, isLoading } = useGetDistributor(id, { query: { enabled: !!id, queryKey: ['distributor', id] } })
  const { data: balance } = useGetDistributorBalance(id, { query: { enabled: !!id, queryKey: ['distributorBalance', id] } })
  
  const { data: invoices } = useListInvoices({
    query: { queryKey: ['distributorInvoices', id], enabled: !!id },
    request: { params: { distributorId: id } } as any
  })
  
  const { data: payments } = useListPayments({
    query: { queryKey: ['distributorPayments', id], enabled: !!id },
    request: { params: { distributorId: id } } as any
  })

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading...</div>
  if (!dist) return <div className="p-8 text-center text-rose-500">Distributor not found</div>

  const totalPurchased = balance?.totalPurchase || 0
  const totalPaid = balance?.totalPaid || 0
  const totalRemaining = balance?.balance || 0
  
  const paidPercentage = totalPurchased > 0 ? Math.min(100, Math.round((totalPaid / totalPurchased) * 100)) : 0

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => setLocation("/distributors")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              {dist.name}
              <Badge variant={dist.status === 'active' ? 'success' : 'destructive'} className="text-sm">
                {dist.status.toUpperCase()}
              </Badge>
            </h2>
            <p className="text-muted-foreground mt-1">Code: {dist.distributorCode}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 hover:bg-emerald-100" onClick={() => setLocation(`/payments/new?distributorId=${id}`)}>
            <Plus className="mr-2 h-4 w-4" /> Add Payment
          </Button>
          <Button onClick={() => setLocation(`/invoices/new?distributorId=${id}`)}>
            <Plus className="mr-2 h-4 w-4" /> Create Invoice
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 border-none shadow-sm">
          <CardHeader className="pb-4 border-b">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5 text-primary" /> Profile Info
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm font-medium leading-none">Phone & CNIC</p>
                <p className="text-sm text-muted-foreground mt-1">{dist.phone}</p>
                <p className="text-xs text-muted-foreground">{dist.cnic}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm font-medium leading-none">Address</p>
                <p className="text-sm text-muted-foreground mt-1">{dist.address}</p>
                <p className="text-sm text-muted-foreground">{dist.city}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Building className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm font-medium leading-none">Account Created</p>
                <p className="text-sm text-muted-foreground mt-1">{formatDate(dist.createdAt)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1 md:col-span-2 border-none shadow-sm">
          <CardHeader className="pb-4 border-b">
            <CardTitle className="text-lg flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" /> Balance Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-3 gap-8 text-center mb-8">
              <div>
                <p className="text-sm text-muted-foreground font-medium mb-1">Total Purchased</p>
                <p className="text-2xl font-bold text-slate-700 dark:text-slate-200">{formatCurrency(totalPurchased)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground font-medium mb-1">Total Paid</p>
                <p className="text-2xl font-bold text-emerald-600">{formatCurrency(totalPaid)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground font-medium mb-1">Outstanding</p>
                <p className="text-2xl font-bold text-rose-600">{formatCurrency(totalRemaining)}</p>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-medium">
                <span className="text-emerald-600">Recovery Rate: {paidPercentage}%</span>
                <span className="text-rose-600">{100 - paidPercentage}% Remaining</span>
              </div>
              <div className="h-3 w-full bg-rose-100 dark:bg-rose-900/30 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 rounded-full" 
                  style={{ width: `${paidPercentage}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-none shadow-sm">
          <CardHeader className="pb-4 border-b flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" /> Recent Invoices
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setLocation(`/invoices?distributorId=${id}`)}>View All</Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="pl-4">Inv #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-center pr-4">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices?.slice(0, 5).map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="pl-4 font-medium">{inv.invoiceNumber}</TableCell>
                    <TableCell>{formatDate(inv.date)}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(inv.totalAmount)}</TableCell>
                    <TableCell className="text-center pr-4">
                      <Badge variant={inv.status === 'paid' ? 'success' : inv.status === 'partial' ? 'warning' : 'destructive'}>
                        {inv.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {!invoices?.length && (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No invoices found.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader className="pb-4 border-b flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" /> Recent Payments
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setLocation(`/payments?distributorId=${id}`)}>View All</Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="pl-4">Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right pr-4">Run. Bal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments?.slice(0, 5).map((pay) => (
                  <TableRow key={pay.id}>
                    <TableCell className="pl-4">{formatDate(pay.date)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{pay.method}</Badge>
                      {pay.referenceNumber && <span className="text-xs text-muted-foreground block mt-1">Ref: {pay.referenceNumber}</span>}
                    </TableCell>
                    <TableCell className="text-right font-medium text-emerald-600">
                      +{formatCurrency(pay.amount)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs pr-4 text-muted-foreground">
                      {formatCurrency(pay.runningBalance || 0)}
                    </TableCell>
                  </TableRow>
                ))}
                {!payments?.length && (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No payments found.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
