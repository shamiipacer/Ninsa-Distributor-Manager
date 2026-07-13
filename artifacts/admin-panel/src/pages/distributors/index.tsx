import { useState } from "react"
import { Link, useLocation } from "wouter"
import { useListDistributors, useBlockDistributor, useActivateDistributor, useDeleteDistributor } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import { Search, Plus, MoreVertical, Edit, Ban, CheckCircle, Trash2, Eye } from "lucide-react"

export default function DistributorsList() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<"active" | "blocked" | "">("")
  const [, setLocation] = useLocation()
  
  const { data: distributors, refetch } = useListDistributors({
    query: {
      queryKey: ["distributors", search, statusFilter],
    },
    request: {
      // @ts-ignore - handled by orval custom fetch
      params: { search, status: statusFilter || undefined }
    }
  })

  const blockMutation = useBlockDistributor()
  const activateMutation = useActivateDistributor()
  const deleteMutation = useDeleteDistributor()

  const handleAction = async (id: number, action: 'block' | 'activate' | 'delete') => {
    if (action === 'delete' && !confirm('Are you sure you want to delete this distributor?')) return
    
    try {
      if (action === 'block') await blockMutation.mutateAsync({ id })
      if (action === 'activate') await activateMutation.mutateAsync({ id })
      if (action === 'delete') await deleteMutation.mutateAsync({ id })
      refetch()
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-3xl font-bold tracking-tight">Distributors</h2>
        <Button onClick={() => setLocation("/distributors/new")}>
          <Plus className="mr-2 h-4 w-4" /> Add Distributor
        </Button>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search name, code, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full sm:w-48"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="pl-6">Distributor Info</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>City</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {distributors?.map((dist) => (
                <TableRow key={dist.id} className="group">
                  <TableCell className="pl-6">
                    <div className="font-medium text-primary hover:underline cursor-pointer" onClick={() => setLocation(`/distributors/${dist.id}`)}>
                      {dist.name}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">Code: {dist.distributorCode}</div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">{dist.phone}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{dist.cnic}</div>
                  </TableCell>
                  <TableCell>{dist.city}</TableCell>
                  <TableCell className="text-right">
                    <div className={`font-semibold ${(dist.balance || 0) > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {formatCurrency(dist.balance || 0)}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={dist.status === 'active' ? 'success' : 'destructive'}>
                      {dist.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setLocation(`/distributors/${dist.id}`)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600">
                        <Edit className="h-4 w-4" />
                      </Button>
                      {dist.status === 'active' ? (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-600" onClick={() => handleAction(dist.id, 'block')}>
                          <Ban className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600" onClick={() => handleAction(dist.id, 'activate')}>
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!distributors?.length && (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    No distributors found.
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
