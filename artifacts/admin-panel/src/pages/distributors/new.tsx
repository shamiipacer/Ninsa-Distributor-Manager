import { useState } from "react"
import { useLocation } from "wouter"
import { useCreateDistributor } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Loader2, Save } from "lucide-react"

export default function NewDistributor() {
  const [, setLocation] = useLocation()
  const createMutation = useCreateDistributor()

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    cnic: "",
    distributorCode: "",
    address: "",
    city: "",
    password: ""
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate({ data: formData }, {
      onSuccess: () => {
        setLocation("/distributors")
      }
    })
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h2 className="text-3xl font-bold tracking-tight">Add New Distributor</h2>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="border-none shadow-sm">
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-lg">Distributor Profile</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Full Name *</Label>
              <Input
id="name"
name="name"
value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})} 
                required 
              />
            </div>
            <div className="space-y-2">
              <Label>Phone Number *</Label>
              <Input 
              id="phone"
name="phone"
                value={formData.phone} 
                onChange={(e) => setFormData({...formData, phone: e.target.value})} 
                required 
              />
            </div>
            <div className="space-y-2">
              <Label>CNIC *</Label>
              <Input 
              id="cnic"
name="cnic"
                value={formData.cnic} 
                onChange={(e) => setFormData({...formData, cnic: e.target.value})} 
                required 
                placeholder="xxxxx-xxxxxxx-x"
              />
            </div>
            <div className="space-y-2">
              <Label>Distributor Code *</Label>
              <Input 
              id="distributorCode"
name="distributorCode"
                value={formData.distributorCode} 
                onChange={(e) => setFormData({...formData, distributorCode: e.target.value})} 
                required 
              />
            </div>
            <div className="space-y-2">
              <Label>City *</Label>
              <Input 
              id="city"
name="city"
                value={formData.city} 
                onChange={(e) => setFormData({...formData, city: e.target.value})} 
                required 
              />
            </div>
            <div className="space-y-2">
              <Label>Initial Password</Label>
              <Input 
              id="password"
name="password"
                type="password"
                value={formData.password} 
                onChange={(e) => setFormData({...formData, password: e.target.value})} 
                placeholder="Leave blank to use default"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Complete Address *</Label>
              <Input 
              id="address"
name="address"
                value={formData.address} 
                onChange={(e) => setFormData({...formData, address: e.target.value})} 
                required 
              />
            </div>
          </CardContent>
          <CardFooter className="bg-muted/20 border-t py-4 px-6 flex justify-end gap-4 rounded-b-xl">
            <Button type="button" variant="outline" onClick={() => window.history.back()}>Cancel</Button>
            <Button type="submit" disabled={createMutation.isPending} className="w-40 shadow-md">
              {createMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Distributor
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}
