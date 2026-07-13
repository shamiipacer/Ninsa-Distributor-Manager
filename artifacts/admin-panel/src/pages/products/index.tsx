import { useState } from "react"
import { useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import { Package, Plus, Edit2, Trash2, Tag } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog"

// Mock Switch component since we didn't write it yet, we'll use a checkbox as fallback or write a simple Switch
export default function Products() {
  const { data: products, refetch } = useListProducts()
  const createMutation = useCreateProduct()
  const updateMutation = useUpdateProduct()
  const deleteMutation = useDeleteProduct()

  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formData, setFormData] = useState({ name: "", unit: "", price: 0, status: "active" as "active"|"inactive" })

  const openNew = () => {
    setEditingId(null)
    setFormData({ name: "", unit: "", price: 0, status: "active" })
    setIsOpen(true)
  }

  const openEdit = (product: any) => {
    setEditingId(product.id)
    setFormData({
      name: product.name,
      unit: product.unit,
      price: product.price,
      status: product.status
    })
    setIsOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this product?")) {
      await deleteMutation.mutateAsync({ id })
      refetch()
    }
  }

  const toggleStatus = async (product: any) => {
    const newStatus = product.status === 'active' ? 'inactive' : 'active'
    await updateMutation.mutateAsync({ id: product.id, data: { status: newStatus } })
    refetch()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (editingId) {
      await updateMutation.mutateAsync({ id: editingId, data: formData })
    } else {
      await createMutation.mutateAsync({ data: formData })
    }
    setIsOpen(false)
    refetch()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Products & Pricing</h2>
        <Button onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" /> Add Product
        </Button>
      </div>

      <Card className="border-none shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="pl-6 w-16"></TableHead>
                <TableHead>Product Name</TableHead>
                <TableHead>SKU / Unit</TableHead>
                <TableHead className="text-right">Unit Price (Rs)</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products?.map((product) => (
                <TableRow key={product.id} className={product.status === 'inactive' ? 'opacity-60 bg-muted/10' : ''}>
                  <TableCell className="pl-6">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Package className="h-5 w-5 text-primary" />
                    </div>
                  </TableCell>
                  <TableCell className="font-medium text-base">{product.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">{product.unit}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-bold text-lg text-emerald-700">
                    {formatCurrency(product.price)}
                  </TableCell>
                  <TableCell className="text-center">
                    <button 
                      onClick={() => toggleStatus(product)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        product.status === 'active' 
                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' 
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {product.status === 'active' ? 'Active' : 'Inactive'}
                    </button>
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => openEdit(product)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-600" onClick={() => handleDelete(product.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!products?.length && (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    No products configured.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Product' : 'Add New Product'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Product Name *</Label>
              <Input 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})} 
                required 
                placeholder="e.g. Super Wash 10s" 
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Unit Size *</Label>
                <Input 
                  value={formData.unit} 
                  onChange={(e) => setFormData({...formData, unit: e.target.value})} 
                  placeholder="e.g. 10s, 50s, 1kg" 
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Price (Rs) *</Label>
                <Input 
                  type="number"
                  min="0"
                  value={formData.price || ''} 
                  onChange={(e) => setFormData({...formData, price: Number(e.target.value)})} 
                  required
                />
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit">Save Product</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
