import { useState } from "react"
import { useListNotifications, useCreateNotification, useMarkAllNotificationsRead, useListDistributors } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils"
import { Bell, CheckCheck, Send, Megaphone, CalendarClock } from "lucide-react"

export default function Notifications() {
  const { data: notifications, refetch } = useListNotifications({ request: { params: { unreadOnly: false } } as any })
  const { data: distributors } = useListDistributors()
  
  const createMutation = useCreateNotification()
  const markAllMutation = useMarkAllNotificationsRead()

  const [title, setTitle] = useState("")
  const [message, setMessage] = useState("")
  const [type, setType] = useState<"reminder" | "announcement">("announcement")
  const [targetDistributor, setTargetDistributor] = useState<string>("")

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title || !message) return
    
    await createMutation.mutateAsync({
      data: {
        type,
        title,
        message,
        distributorId: targetDistributor ? Number(targetDistributor) : null
      }
    })
    
    setTitle("")
    setMessage("")
    refetch()
    alert("Notification sent successfully")
  }

  const handleMarkAllRead = async () => {
    await markAllMutation.mutateAsync(undefined)
    refetch()
  }

  const getIcon = (type: string) => {
    if (type === 'announcement') return <Megaphone className="h-5 w-5 text-blue-500" />
    if (type === 'reminder') return <CalendarClock className="h-5 w-5 text-amber-500" />
    return <Bell className="h-5 w-5 text-gray-500" />
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Notifications</h2>
        <Button variant="outline" onClick={handleMarkAllRead}>
          <CheckCheck className="mr-2 h-4 w-4" /> Mark All Read
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {notifications?.map((notif) => (
            <Card key={notif.id} className={`border-none shadow-sm transition-colors ${!notif.isRead ? 'bg-primary/5 border-l-4 border-l-primary' : ''}`}>
              <CardContent className="p-4 flex gap-4">
                <div className="mt-1 flex-shrink-0">
                  {getIcon(notif.type)}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h4 className={`font-semibold ${!notif.isRead ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                      {notif.title}
                    </h4>
                    <span className="text-xs text-muted-foreground whitespace-nowrap ml-4">
                      {formatDate(notif.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm mt-1 text-slate-600 dark:text-slate-400">{notif.message}</p>
                  <div className="mt-2">
                    <Badge variant="outline" className="text-xs uppercase bg-white dark:bg-slate-900">{notif.type}</Badge>
                    {notif.distributorId && (
                      <Badge variant="secondary" className="ml-2 text-xs">Direct Message</Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {notifications?.length === 0 && (
            <div className="p-12 text-center text-muted-foreground bg-white dark:bg-slate-900 rounded-xl border border-dashed">
              <Bell className="mx-auto h-8 w-8 mb-3 opacity-20" />
              No notifications history.
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <Card className="border-none shadow-sm sticky top-24">
            <CardHeader className="bg-primary/5 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Send className="h-4 w-4" /> Send Notification
              </CardTitle>
              <CardDescription>Broadcast to all or target specific distributor</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleSend} className="space-y-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={type} onChange={(e) => setType(e.target.value as any)}>
                    <option value="announcement">Announcement</option>
                    <option value="reminder">Payment Reminder</option>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label>Target Audience</Label>
                  <Select value={targetDistributor} onChange={(e) => setTargetDistributor(e.target.value)}>
                    <option value="">All Distributors (Broadcast)</option>
                    {distributors?.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input 
                    value={title} 
                    onChange={(e) => setTitle(e.target.value)} 
                    placeholder="E.g. Eid Discount Offer" 
                    required 
                  />
                </div>

                <div className="space-y-2">
                  <Label>Message</Label>
                  <textarea 
                    className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    placeholder="Write your message here..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                  />
                </div>

                <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Sending..." : "Send Now"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
