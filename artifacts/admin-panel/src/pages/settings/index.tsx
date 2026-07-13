import { useState, useEffect } from "react"
import { useGetSettings, useUpdateSettings } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Save, Building2, Receipt, Phone, MapPin } from "lucide-react"

export default function Settings() {
  const { data: settings, refetch } = useGetSettings()
  const updateMutation = useUpdateSettings()

  const [formData, setFormData] = useState({
    companyName: "",
    phone: "",
    address: "",
    gst: "",
    invoicePrefix: "",
    currency: "PKR"
  })

  useEffect(() => {
    if (settings) {
      setFormData({
        companyName: settings.companyName || "",
        phone: settings.phone || "",
        address: settings.address || "",
        gst: settings.gst || "",
        invoicePrefix: settings.invoicePrefix || "INV-",
        currency: settings.currency || "PKR"
      })
    }
  }, [settings])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateMutation.mutateAsync({ data: formData })
    alert("Settings saved successfully!")
    refetch()
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">System Settings</h2>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6">
          <Card className="border-none shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5 text-primary" /> Company Profile</CardTitle>
              <CardDescription>This information will appear on invoices and reports.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 md:col-span-2">
                <Label>Company Name *</Label>
                <Input 
                  value={formData.companyName} 
                  onChange={(e) => setFormData({...formData, companyName: e.target.value})} 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-2"><Phone className="h-3 w-3" /> Phone Number *</Label>
                <Input 
                  value={formData.phone} 
                  onChange={(e) => setFormData({...formData, phone: e.target.value})} 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label>GST / NTN Number</Label>
                <Input 
                  value={formData.gst} 
                  onChange={(e) => setFormData({...formData, gst: e.target.value})} 
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label className="flex items-center gap-2"><MapPin className="h-3 w-3" /> Official Address *</Label>
                <Input 
                  value={formData.address} 
                  onChange={(e) => setFormData({...formData, address: e.target.value})} 
                  required 
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2"><Receipt className="h-5 w-5 text-primary" /> Invoicing Settings</CardTitle>
              <CardDescription>Configure how invoices are generated and numbered.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Invoice Prefix *</Label>
                <Input 
                  value={formData.invoicePrefix} 
                  onChange={(e) => setFormData({...formData, invoicePrefix: e.target.value})} 
                  required 
                />
                <p className="text-xs text-muted-foreground mt-1">Example: {formData.invoicePrefix}2024-001</p>
              </div>
              <div className="space-y-2">
                <Label>Default Currency *</Label>
                <Input 
                  value={formData.currency} 
                  onChange={(e) => setFormData({...formData, currency: e.target.value})} 
                  required 
                  disabled
                  className="bg-muted"
                />
              </div>
            </CardContent>
            <CardFooter className="bg-muted/20 border-t py-4 px-6 flex justify-end">
              <Button type="submit" disabled={updateMutation.isPending} className="w-32">
                {updateMutation.isPending ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save All</>}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </form>
    </div>
  )
}
