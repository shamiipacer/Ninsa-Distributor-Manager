import { useGetDashboardSummary, useGetMonthlySales, useGetTopDistributors, useGetRecentActivity } from "@workspace/api-client-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Users, CreditCard, Banknote, FileText, ArrowRightLeft, TrendingUp, Wallet, ArrowUpRight, ArrowDownLeft, Bell } from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

export default function Dashboard() {
  const { data: summary } = useGetDashboardSummary()
  const { data: monthlySales } = useGetMonthlySales()
  const { data: topDistributors } = useGetTopDistributors()
  const { data: recentActivity } = useGetRecentActivity()

  const stats = [
    {
      name: "Today's Sales",
      value: summary?.todaySales,
      icon: TrendingUp,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-100 dark:bg-blue-900/30",
      isCurrency: true
    },
    {
      name: "Pending Payments",
      value: summary?.pendingPayments,
      icon: Banknote,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-100 dark:bg-amber-900/30",
      isCurrency: true
    },
    {
      name: "Outstanding Amount",
      value: summary?.outstandingAmount,
      icon: Wallet,
      color: "text-rose-600 dark:text-rose-400",
      bg: "bg-rose-100 dark:bg-rose-900/30",
      isCurrency: true
    },
    {
      name: "Total Payments Received",
      value: summary?.totalPaymentsReceived,
      icon: CreditCard,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-100 dark:bg-emerald-900/30",
      isCurrency: true
    },
    {
      name: "Total Sales",
      value: summary?.totalSales,
      icon: FileText,
      color: "text-indigo-600 dark:text-indigo-400",
      bg: "bg-indigo-100 dark:bg-indigo-900/30",
      isCurrency: true
    },
    {
      name: "Total Distributors",
      value: summary?.totalDistributors,
      icon: Users,
      color: "text-violet-600 dark:text-violet-400",
      bg: "bg-violet-100 dark:bg-violet-900/30",
      isCurrency: false
    },
  ]

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Dashboard Overview</h2>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat, i) => (
          <Card key={i} className="border-none shadow-sm bg-card hover:shadow-md transition-shadow">
            <CardContent className="p-6 flex items-center gap-4">
              <div className={`p-4 rounded-xl ${stat.bg} ${stat.color}`}>
                <stat.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{stat.name}</p>
                <h3 className="text-2xl font-bold tracking-tight mt-1">
                  {stat.value !== undefined ? (stat.isCurrency ? formatCurrency(stat.value) : stat.value) : "---"}
                </h3>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
        <Card className="col-span-1 lg:col-span-2 shadow-sm border-none">
          <CardHeader>
            <CardTitle>Revenue & Collections (Last 12 Months)</CardTitle>
            <CardDescription>Monthly comparison of sales vs payments received</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[350px] w-full mt-4">
              {monthlySales && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlySales} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="monthLabel" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} dy={10} />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 12 }} 
                      tickFormatter={(value) => `Rs ${value / 1000}k`}
                      dx={-10}
                    />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      cursor={{ fill: 'rgba(0, 0, 0, 0.05)' }}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                    <Bar dataKey="totalSales" name="Sales" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    <Bar dataKey="totalPayments" name="Payments" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1 shadow-sm border-none">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest transactions and updates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {recentActivity?.map((activity) => (
                <div key={activity.id} className="flex gap-4">
                  <div className={`mt-0.5 rounded-full p-2 flex-shrink-0 h-9 w-9 flex items-center justify-center
                    ${activity.type === 'payment' ? 'bg-emerald-100 text-emerald-600' : 
                      activity.type === 'invoice' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'}
                  `}>
                    {activity.type === 'payment' ? <ArrowDownLeft className="h-4 w-4" /> : 
                     activity.type === 'invoice' ? <ArrowUpRight className="h-4 w-4" /> : 
                     <Bell className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">{activity.description}</p>
                    {activity.amount && (
                      <p className={`text-sm font-semibold mt-1 ${activity.type === 'payment' ? 'text-emerald-600' : 'text-blue-600'}`}>
                        {formatCurrency(activity.amount)}
                      </p>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDate(activity.createdAt)}
                  </div>
                </div>
              ))}
              {!recentActivity?.length && (
                <div className="text-center py-8 text-muted-foreground">No recent activity</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm border-none">
        <CardHeader>
          <CardTitle>Top Distributors</CardTitle>
          <CardDescription>Highest volume purchasers</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Distributor</TableHead>
                <TableHead>Code</TableHead>
                <TableHead className="text-right">Total Purchased</TableHead>
                <TableHead className="text-right">Total Paid</TableHead>
                <TableHead className="text-right">Current Balance</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topDistributors?.map((dist) => (
                <TableRow key={dist.distributorId}>
                  <TableCell className="font-medium">{dist.name}</TableCell>
                  <TableCell>{dist.distributorCode || "-"}</TableCell>
                  <TableCell className="text-right">{formatCurrency(dist.totalPurchase)}</TableCell>
                  <TableCell className="text-right text-emerald-600">{formatCurrency(dist.totalPaid)}</TableCell>
                  <TableCell className="text-right text-rose-600 font-medium">{formatCurrency(dist.balance)}</TableCell>
                  <TableCell className="text-center">
                    {dist.balance > 0 ? (
                      <Badge variant="warning">Owes Money</Badge>
                    ) : (
                      <Badge variant="success">Cleared</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {!topDistributors?.length && (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No data available.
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
