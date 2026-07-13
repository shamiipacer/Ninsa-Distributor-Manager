import { useState } from "react"
import { useGetSalesReport, useGetOutstandingReport, useGetAnalytics, useListBranches } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/lib/utils"
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from "recharts"
import { Download, FileText, PieChart as PieIcon, TrendingUp, Wallet } from "lucide-react"

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function Reports() {
  const [activeTab, setActiveTab] = useState<'sales' | 'analytics' | 'outstanding'>('sales')
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [branchId, setBranchId] = useState("")

  const { data: branches } = useListBranches()

  const { data: salesReport } = useGetSalesReport({
    query: { queryKey: ['salesReport', dateFrom, dateTo, branchId], enabled: activeTab === 'sales' },
    request: { params: { dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, branchId: branchId ? Number(branchId) : undefined } } as any
  })

  const { data: outstandingReport } = useGetOutstandingReport({
    query: { queryKey: ['outstandingReport'], enabled: activeTab === 'outstanding' }
  })

  const { data: analytics } = useGetAnalytics({
    query: { queryKey: ['analytics'], enabled: activeTab === 'analytics' }
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-3xl font-bold tracking-tight">Reports & Analytics</h2>
        <Button variant="outline">
          <Download className="mr-2 h-4 w-4" /> Export Report
        </Button>
      </div>

      <div className="flex border-b">
        <button 
          className={`px-4 py-3 font-medium text-sm border-b-2 ${activeTab === 'sales' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('sales')}
        >
          Sales Report
        </button>
        <button 
          className={`px-4 py-3 font-medium text-sm border-b-2 ${activeTab === 'analytics' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('analytics')}
        >
          Analytics
        </button>
        <button 
          className={`px-4 py-3 font-medium text-sm border-b-2 ${activeTab === 'outstanding' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('outstanding')}
        >
          Outstanding Balances
        </button>
      </div>

      {activeTab === 'sales' && (
        <div className="space-y-6">
          <Card className="border-none shadow-sm">
            <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-end">
              <div className="space-y-2 flex-1 w-full">
                <label className="text-xs font-medium">From Date</label>
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div className="space-y-2 flex-1 w-full">
                <label className="text-xs font-medium">To Date</label>
                <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
              <div className="space-y-2 flex-1 w-full">
                <label className="text-xs font-medium">Branch</label>
                <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                  <option value="">All Branches</option>
                  {branches?.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              </div>
            </CardContent>
          </Card>

          {salesReport && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-sm bg-blue-50/50 dark:bg-blue-900/10">
                  <CardContent className="p-6">
                    <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">Total Sales Amount</p>
                    <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{formatCurrency(salesReport.totalAmount)}</p>
                  </CardContent>
                </Card>
                <Card className="border-none shadow-sm bg-emerald-50/50 dark:bg-emerald-900/10">
                  <CardContent className="p-6">
                    <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400 mb-1">Total Invoices</p>
                    <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{salesReport.totalInvoices}</p>
                  </CardContent>
                </Card>
                <Card className="border-none shadow-sm bg-amber-50/50 dark:bg-amber-900/10">
                  <CardContent className="p-6">
                    <p className="text-sm font-medium text-amber-600 dark:text-amber-400 mb-1">Total Packets Sold</p>
                    <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{salesReport.totalPackets}</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="border-none shadow-sm">
                  <CardHeader className="border-b pb-4">
                    <CardTitle className="text-lg">Sales by Branch</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead className="pl-6">Branch</TableHead>
                          <TableHead className="text-right">Invoices</TableHead>
                          <TableHead className="text-right pr-6">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {salesReport.byBranch.map((item) => (
                          <TableRow key={item.label}>
                            <TableCell className="pl-6 font-medium">{item.label}</TableCell>
                            <TableCell className="text-right">{item.count}</TableCell>
                            <TableCell className="text-right pr-6">{formatCurrency(item.value)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
                
                <Card className="border-none shadow-sm">
                  <CardHeader className="border-b pb-4">
                    <CardTitle className="text-lg">Sales by Status</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead className="pl-6">Status</TableHead>
                          <TableHead className="text-right">Count</TableHead>
                          <TableHead className="text-right pr-6">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {salesReport.byStatus.map((item) => (
                          <TableRow key={item.label}>
                            <TableCell className="pl-6 font-medium capitalize">{item.label}</TableCell>
                            <TableCell className="text-right">{item.count}</TableCell>
                            <TableCell className="text-right pr-6">{formatCurrency(item.value)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'analytics' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><PieIcon className="h-5 w-5 text-primary" /> Product Breakdown</CardTitle>
                <CardDescription>Sales quantity by product type</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.productBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="totalQuantity"
                        nameKey="productName"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {analytics.productBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip formatter={(value: number) => [value + ' packets', 'Quantity']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" /> Collection Rate</CardTitle>
                <CardDescription>Overall percentage of paid invoices vs total sales</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center h-[300px]">
                <div className="relative h-48 w-48 rounded-full border-[12px] border-slate-100 flex items-center justify-center">
                  <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      fill="none"
                      stroke="hsl(var(--primary))"
                      strokeWidth="12"
                      strokeDasharray={`${(analytics.collectionRate / 100) * 276} 276`}
                      className="transition-all duration-1000 ease-out"
                    />
                  </svg>
                  <div className="text-center z-10">
                    <span className="text-4xl font-bold">{analytics.collectionRate}%</span>
                    <p className="text-sm text-muted-foreground mt-1">Collected</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'outstanding' && (
        <Card className="border-none shadow-sm">
          <CardHeader className="border-b pb-4">
            <CardTitle className="flex items-center gap-2"><Wallet className="h-5 w-5 text-rose-500" /> Outstanding Balances</CardTitle>
            <CardDescription>Distributors with pending payments</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="pl-6">Distributor</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead className="text-right">Total Purchase</TableHead>
                  <TableHead className="text-right">Total Paid</TableHead>
                  <TableHead className="text-right pr-6">Remaining Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Re-using top distributors logic here or outstanding report data. Assuming outstandingReport is an array of DistributorRanking */}
                {(outstandingReport as any)?.map((dist: any) => (
                  <TableRow key={dist.distributorId}>
                    <TableCell className="pl-6 font-medium">{dist.name}</TableCell>
                    <TableCell>{dist.distributorCode}</TableCell>
                    <TableCell className="text-right">{formatCurrency(dist.totalPurchase)}</TableCell>
                    <TableCell className="text-right text-emerald-600">{formatCurrency(dist.totalPaid)}</TableCell>
                    <TableCell className="text-right pr-6 font-bold text-rose-600">{formatCurrency(dist.balance)}</TableCell>
                  </TableRow>
                ))}
                {!(outstandingReport as any)?.length && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                      No outstanding balances found. All clear!
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

    </div>
  )
}
