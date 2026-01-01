import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Check, 
  X, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar,
  User,
  Loader2
} from "lucide-react";
import type { Lead, LeadStatus } from "@shared/schema";
import { PRICING, ADDONS, type AddonType } from "@shared/schema";
import { format } from "date-fns";

const planNames: Record<string, string> = {
  basic: PRICING.basic.name,
  deep: PRICING.deep.name,
  large: PRICING.large.name,
  commercial: PRICING.commercial.name,
};

export default function LeadsPage() {
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("morning");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: leads, isLoading } = useQuery<Lead[]>({
    queryKey: ["/api/leads"],
  });

  const verifyMutation = useMutation({
    mutationFn: async ({ leadId, scheduledDate, scheduledTime }: { leadId: string; scheduledDate: string; scheduledTime: string }) => {
      const response = await apiRequest("POST", `/api/leads/${leadId}/verify`, { scheduledDate, scheduledTime });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({ title: "Lead Verified", description: "Customer and job have been created." });
      setScheduleDialogOpen(false);
      setSelectedLead(null);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to verify lead.", variant: "destructive" });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (leadId: string) => {
      const response = await apiRequest("POST", `/api/leads/${leadId}/reject`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "Lead Rejected", description: "The lead has been marked as rejected." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to reject lead.", variant: "destructive" });
    },
  });

  const unverifiedLeads = leads?.filter(l => l.status === "unverified") ?? [];
  const verifiedLeads = leads?.filter(l => l.status === "verified") ?? [];
  const allLeads = leads ?? [];

  const handleVerifyClick = (lead: Lead) => {
    setSelectedLead(lead);
    setScheduledDate(lead.preferredDate ?? "");
    setScheduledTime(lead.preferredTime ?? "morning");
    setScheduleDialogOpen(true);
  };

  const handleVerifySubmit = () => {
    if (!selectedLead || !scheduledDate) {
      toast({ title: "Error", description: "Please select a date.", variant: "destructive" });
      return;
    }
    verifyMutation.mutate({
      leadId: selectedLead.id,
      scheduledDate,
      scheduledTime,
    });
  };

  const LeadCard = ({ lead }: { lead: Lead }) => (
    <Card className="overflow-visible" data-testid={`lead-card-${lead.id}`}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-semibold text-lg">{lead.firstName} {lead.lastName}</h3>
            <p className="text-sm text-muted-foreground">
              {planNames[lead.planType]} • {lead.panelCount} panels
            </p>
          </div>
          <Badge variant={
            lead.status === "verified" ? "default" :
            lead.status === "rejected" ? "destructive" : "secondary"
          }>
            {lead.status}
          </Badge>
        </div>

        <div className="space-y-2 text-sm mb-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Mail className="h-4 w-4" />
            <span>{lead.email}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Phone className="h-4 w-4" />
            <span>{lead.phone}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="h-4 w-4" />
            <span>{lead.address}, {lead.city}, {lead.state} {lead.zipCode}</span>
          </div>
          {lead.preferredDate && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Preferred: {format(new Date(lead.preferredDate), "MMM d, yyyy")} ({lead.preferredTime})</span>
            </div>
          )}
        </div>

        {lead.addons && lead.addons.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {lead.addons.map((addon) => (
              <Badge key={addon} variant="outline" size="sm">
                {ADDONS[addon as AddonType]?.name}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-4 pt-4 border-t">
          <div className="text-lg font-semibold">${lead.estimatedPrice}</div>
          {lead.status === "unverified" && (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => rejectMutation.mutate(lead.id)}
                disabled={rejectMutation.isPending}
                data-testid={`button-reject-${lead.id}`}
              >
                <X className="h-4 w-4 mr-1" />
                Reject
              </Button>
              <Button
                size="sm"
                onClick={() => handleVerifyClick(lead)}
                data-testid={`button-verify-${lead.id}`}
              >
                <Check className="h-4 w-4 mr-1" />
                Verify & Schedule
              </Button>
            </div>
          )}
        </div>

        {lead.notes && (
          <div className="mt-4 pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium">Notes:</span> {lead.notes}
            </p>
          </div>
        )}

        <div className="mt-2 text-xs text-muted-foreground">
          Submitted {format(new Date(lead.createdAt), "MMM d, yyyy 'at' h:mm a")}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Leads</h1>
        <p className="text-muted-foreground">Manage customer inquiries and convert them to scheduled jobs.</p>
      </div>

      <Tabs defaultValue="unverified">
        <TabsList>
          <TabsTrigger value="unverified" data-testid="tab-unverified">
            Unverified ({unverifiedLeads.length})
          </TabsTrigger>
          <TabsTrigger value="verified" data-testid="tab-verified">
            Verified ({verifiedLeads.length})
          </TabsTrigger>
          <TabsTrigger value="all" data-testid="tab-all">
            All ({allLeads.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="unverified" className="mt-6">
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-64" />)}
            </div>
          ) : unverifiedLeads.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <User className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No unverified leads</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {unverifiedLeads.map(lead => <LeadCard key={lead.id} lead={lead} />)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="verified" className="mt-6">
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-64" />)}
            </div>
          ) : verifiedLeads.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Check className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No verified leads</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {verifiedLeads.map(lead => <LeadCard key={lead.id} lead={lead} />)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="all" className="mt-6">
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-64" />)}
            </div>
          ) : allLeads.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <User className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No leads yet</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {allLeads.map(lead => <LeadCard key={lead.id} lead={lead} />)}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Schedule Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify & Schedule Job</DialogTitle>
            <DialogDescription>
              Confirm the job details for {selectedLead?.firstName} {selectedLead?.lastName}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="schedule-date">Scheduled Date</Label>
              <Input
                id="schedule-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                data-testid="input-schedule-date"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="schedule-time">Scheduled Time</Label>
              <select
                id="schedule-time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                data-testid="select-schedule-time"
              >
                <option value="morning">Morning (8am - 12pm)</option>
                <option value="afternoon">Afternoon (12pm - 5pm)</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleVerifySubmit} disabled={verifyMutation.isPending} data-testid="button-confirm-verify">
              {verifyMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                "Confirm & Schedule"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
