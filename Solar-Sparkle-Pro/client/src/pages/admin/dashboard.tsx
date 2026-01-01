import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Users, 
  Calendar, 
  DollarSign, 
  ClipboardCheck,
  TrendingUp,
  Clock
} from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import type { Lead, Job, Customer } from "@shared/schema";

export default function AdminDashboard() {
  const { data: leads, isLoading: leadsLoading } = useQuery<Lead[]>({
    queryKey: ["/api/leads"],
  });

  const { data: jobs, isLoading: jobsLoading } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  const { data: customers, isLoading: customersLoading } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const unverifiedLeads = leads?.filter(l => l.status === "unverified") ?? [];
  const verifiedLeads = leads?.filter(l => l.status === "verified") ?? [];
  const scheduledJobs = jobs?.filter(j => j.status === "scheduled") ?? [];
  const completedJobs = jobs?.filter(j => j.status === "completed") ?? [];
  
  const todayStr = new Date().toISOString().split("T")[0];
  const todaysJobs = jobs?.filter(j => j.scheduledDate === todayStr) ?? [];

  const totalRevenue = completedJobs.reduce((sum, job) => sum + parseFloat(job.price), 0);

  const isLoading = leadsLoading || jobsLoading || customersLoading;

  const stats = [
    { 
      title: "Unverified Leads", 
      value: unverifiedLeads.length, 
      icon: Users, 
      color: "text-orange-500",
      link: "/admin/leads"
    },
    { 
      title: "Scheduled Jobs", 
      value: scheduledJobs.length, 
      icon: Calendar, 
      color: "text-blue-500",
      link: "/admin/schedule"
    },
    { 
      title: "Total Customers", 
      value: customers?.length ?? 0, 
      icon: ClipboardCheck, 
      color: "text-green-500",
      link: "/admin/customers"
    },
    { 
      title: "Total Revenue", 
      value: `$${totalRevenue.toLocaleString()}`, 
      icon: DollarSign, 
      color: "text-primary",
      link: "/admin/invoices"
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back! Here's an overview of your business.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.title} href={stat.link}>
            <Card className="hover-elevate cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <div className="text-2xl font-bold">{stat.value}</div>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Today's Jobs */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Today's Jobs
                </CardTitle>
                <CardDescription>Jobs scheduled for today</CardDescription>
              </div>
              <Link href="/admin/schedule">
                <Button variant="outline" size="sm">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : todaysJobs.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No jobs scheduled for today</p>
            ) : (
              <div className="space-y-3">
                {todaysJobs.slice(0, 5).map((job) => (
                  <div key={job.id} className="flex items-center justify-between gap-4 p-3 rounded-lg bg-muted/50">
                    <div>
                      <p className="font-medium">Job #{job.id.slice(0, 8)}</p>
                      <p className="text-sm text-muted-foreground">
                        {job.scheduledTime === "morning" ? "8am - 12pm" : 
                         job.scheduledTime === "afternoon" ? "12pm - 5pm" : "Flexible"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={
                        job.status === "completed" ? "default" :
                        job.status === "in_progress" ? "secondary" : "outline"
                      }>
                        {job.status.replace("_", " ")}
                      </Badge>
                      <span className="font-semibold">${job.price}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Leads */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Recent Leads
                </CardTitle>
                <CardDescription>New customer inquiries</CardDescription>
              </div>
              <Link href="/admin/leads">
                <Button variant="outline" size="sm">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : !leads || leads.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No leads yet</p>
            ) : (
              <div className="space-y-3">
                {leads.slice(0, 5).map((lead) => (
                  <div key={lead.id} className="flex items-center justify-between gap-4 p-3 rounded-lg bg-muted/50">
                    <div>
                      <p className="font-medium">{lead.firstName} {lead.lastName}</p>
                      <p className="text-sm text-muted-foreground">
                        {lead.panelCount} panels • {lead.planType}
                      </p>
                    </div>
                    <Badge variant={
                      lead.status === "verified" ? "default" :
                      lead.status === "rejected" ? "destructive" : "secondary"
                    }>
                      {lead.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
