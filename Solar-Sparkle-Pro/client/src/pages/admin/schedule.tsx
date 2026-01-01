import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Calendar,
  Clock,
  MapPin,
  User,
  Play,
  CheckCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Camera,
  Upload,
  X,
  Image as ImageIcon
} from "lucide-react";
import type { Job, Customer } from "@shared/schema";
import { PRICING, ADDONS, type AddonType } from "@shared/schema";
import { format, addDays, startOfWeek, isSameDay, parseISO } from "date-fns";

const planNames: Record<string, string> = {
  basic: PRICING.basic.name,
  deep: PRICING.deep.name,
  large: PRICING.large.name,
  commercial: PRICING.commercial.name,
};

const statusColors: Record<string, string> = {
  scheduled: "bg-blue-500",
  in_progress: "bg-yellow-500",
  completed: "bg-green-500",
  cancelled: "bg-gray-500",
};

export default function SchedulePage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [selectedJob, setSelectedJob] = useState<(Job & { customer?: Customer }) | null>(null);
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const [completionNotes, setCompletionNotes] = useState("");
  const [beforePhotos, setBeforePhotos] = useState<File[]>([]);
  const [afterPhotos, setAfterPhotos] = useState<File[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const beforeInputRef = useRef<HTMLInputElement>(null);
  const afterInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: jobs, isLoading: jobsLoading } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  const { data: customers } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const startJobMutation = useMutation({
    mutationFn: async (jobId: string) => {
      const response = await apiRequest("POST", `/api/jobs/${jobId}/start`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({ title: "Job Started", description: "Job is now in progress." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to start job.", variant: "destructive" });
    },
  });

  const uploadPhotos = async (jobId: string, type: "before" | "after", files: File[]) => {
    if (files.length === 0) return;
    
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("photos", file);
    });
    formData.append("type", type);
    
    const response = await fetch(`/api/jobs/${jobId}/photos`, {
      method: "POST",
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error(`Failed to upload ${type} photos`);
    }
  };

  const completeJobMutation = useMutation({
    mutationFn: async ({ jobId, notes }: { jobId: string; notes: string }) => {
      setUploadingPhotos(true);
      
      try {
        if (beforePhotos.length > 0) {
          await uploadPhotos(jobId, "before", beforePhotos);
        }
        if (afterPhotos.length > 0) {
          await uploadPhotos(jobId, "after", afterPhotos);
        }
      } finally {
        setUploadingPhotos(false);
      }
      
      const response = await apiRequest("POST", `/api/jobs/${jobId}/complete`, { notes });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      toast({ title: "Job Completed", description: "Invoice has been generated." });
      setCompleteDialogOpen(false);
      setSelectedJob(null);
      setCompletionNotes("");
      setBeforePhotos([]);
      setAfterPhotos([]);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to complete job.", variant: "destructive" });
    },
  });

  const getCustomerForJob = (job: Job): Customer | undefined => {
    return customers?.find(c => c.id === job.customerId);
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getJobsForDate = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return jobs?.filter(job => job.scheduledDate === dateStr) ?? [];
  };

  const selectedDateJobs = getJobsForDate(selectedDate);

  const handleCompleteClick = (job: Job) => {
    setSelectedJob({ ...job, customer: getCustomerForJob(job) });
    setCompletionNotes(job.notes ?? "");
    setBeforePhotos([]);
    setAfterPhotos([]);
    setCompleteDialogOpen(true);
  };

  const handleFileSelect = (files: FileList | null, type: "before" | "after") => {
    if (!files) return;
    const newFiles = Array.from(files);
    if (type === "before") {
      setBeforePhotos(prev => [...prev, ...newFiles]);
    } else {
      setAfterPhotos(prev => [...prev, ...newFiles]);
    }
  };

  const removePhoto = (index: number, type: "before" | "after") => {
    if (type === "before") {
      setBeforePhotos(prev => prev.filter((_, i) => i !== index));
    } else {
      setAfterPhotos(prev => prev.filter((_, i) => i !== index));
    }
  };

  const handleDrop = useCallback((e: React.DragEvent, type: "before" | "after") => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    handleFileSelect(files, type);
  }, []);

  const handleCompleteSubmit = () => {
    if (!selectedJob) return;
    completeJobMutation.mutate({ jobId: selectedJob.id, notes: completionNotes });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Schedule</h1>
        <p className="text-muted-foreground">View and manage your scheduled cleaning jobs.</p>
      </div>

      {/* Week Navigation */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setWeekStart(addDays(weekStart, -7))}
              data-testid="button-prev-week"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="font-medium">
              {format(weekStart, "MMM d")} - {format(addDays(weekStart, 6), "MMM d, yyyy")}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setWeekStart(addDays(weekStart, 7))}
              data-testid="button-next-week"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((day) => {
              const dayJobs = getJobsForDate(day);
              const isSelected = isSameDay(day, selectedDate);
              const isToday = isSameDay(day, new Date());

              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelectedDate(day)}
                  className={`p-3 rounded-lg text-center transition-colors ${
                    isSelected 
                      ? "bg-primary text-primary-foreground" 
                      : isToday 
                        ? "bg-accent" 
                        : "hover:bg-muted"
                  }`}
                  data-testid={`day-${format(day, "yyyy-MM-dd")}`}
                >
                  <div className="text-xs mb-1">{format(day, "EEE")}</div>
                  <div className="text-lg font-semibold">{format(day, "d")}</div>
                  {dayJobs.length > 0 && (
                    <div className="flex items-center justify-center gap-1 mt-1">
                      {dayJobs.slice(0, 3).map((job) => (
                        <div
                          key={job.id}
                          className={`h-2 w-2 rounded-full ${statusColors[job.status]}`}
                        />
                      ))}
                      {dayJobs.length > 3 && (
                        <span className="text-xs">+{dayJobs.length - 3}</span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Selected Day Jobs */}
      <div>
        <h2 className="text-lg font-semibold mb-4">
          Jobs for {format(selectedDate, "EEEE, MMMM d, yyyy")}
        </h2>

        {jobsLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-32" />)}
          </div>
        ) : selectedDateJobs.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No jobs scheduled for this day</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {selectedDateJobs.map((job) => {
              const customer = getCustomerForJob(job);
              return (
                <Card key={job.id} data-testid={`job-card-${job.id}`}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge variant={
                            job.status === "completed" ? "default" :
                            job.status === "in_progress" ? "secondary" : "outline"
                          }>
                            {job.status.replace("_", " ")}
                          </Badge>
                          <Badge variant="outline">{planNames[job.planType]}</Badge>
                        </div>

                        {customer && (
                          <div className="space-y-1 text-sm">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">{customer.firstName} {customer.lastName}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <MapPin className="h-4 w-4" />
                              <span>{customer.address}, {customer.city}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Clock className="h-4 w-4" />
                              <span>
                                {job.scheduledTime === "morning" ? "8am - 12pm" : 
                                 job.scheduledTime === "afternoon" ? "12pm - 5pm" : "Flexible"}
                              </span>
                            </div>
                          </div>
                        )}

                        {job.addons && job.addons.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            {job.addons.map((addon) => (
                              <Badge key={addon} variant="outline" className="text-xs">
                                {ADDONS[addon as AddonType]?.name}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="text-right">
                        <div className="text-xl font-bold mb-2">${job.price}</div>
                        {job.status === "scheduled" && (
                          <Button
                            size="sm"
                            onClick={() => startJobMutation.mutate(job.id)}
                            disabled={startJobMutation.isPending}
                            data-testid={`button-start-${job.id}`}
                          >
                            <Play className="h-4 w-4 mr-1" />
                            Start Job
                          </Button>
                        )}
                        {job.status === "in_progress" && (
                          <Button
                            size="sm"
                            onClick={() => handleCompleteClick(job)}
                            data-testid={`button-complete-${job.id}`}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Complete
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Complete Job Dialog */}
      <Dialog open={completeDialogOpen} onOpenChange={setCompleteDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Complete Job</DialogTitle>
            <DialogDescription>
              Upload before/after photos and mark this job as completed.
            </DialogDescription>
          </DialogHeader>

          {selectedJob?.customer && (
            <div className="py-2 space-y-1 text-sm border-b pb-4">
              <p><span className="font-medium">Customer:</span> {selectedJob.customer.firstName} {selectedJob.customer.lastName}</p>
              <p><span className="font-medium">Service:</span> {planNames[selectedJob.planType]}</p>
              <p><span className="font-medium">Amount:</span> ${selectedJob.price}</p>
            </div>
          )}

          <Tabs defaultValue="before" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="before" data-testid="tab-before-photos">
                <Camera className="h-4 w-4 mr-2" />
                Before Photos ({beforePhotos.length})
              </TabsTrigger>
              <TabsTrigger value="after" data-testid="tab-after-photos">
                <Camera className="h-4 w-4 mr-2" />
                After Photos ({afterPhotos.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="before" className="mt-4">
              <input
                ref={beforeInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files, "before")}
                data-testid="input-before-photos"
              />
              <div
                className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors hover:border-primary hover:bg-muted/50"
                onClick={() => beforeInputRef.current?.click()}
                onDrop={(e) => handleDrop(e, "before")}
                onDragOver={(e) => e.preventDefault()}
                data-testid="dropzone-before"
              >
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Click or drag photos to upload
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Photos of panels before cleaning
                </p>
              </div>

              {beforePhotos.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mt-4">
                  {beforePhotos.map((file, idx) => (
                    <div key={idx} className="relative group">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Before ${idx + 1}`}
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(idx, "before")}
                        className="absolute top-1 right-1 bg-background/80 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        data-testid={`button-remove-before-${idx}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="after" className="mt-4">
              <input
                ref={afterInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files, "after")}
                data-testid="input-after-photos"
              />
              <div
                className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors hover:border-primary hover:bg-muted/50"
                onClick={() => afterInputRef.current?.click()}
                onDrop={(e) => handleDrop(e, "after")}
                onDragOver={(e) => e.preventDefault()}
                data-testid="dropzone-after"
              >
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Click or drag photos to upload
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Photos of panels after cleaning
                </p>
              </div>

              {afterPhotos.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mt-4">
                  {afterPhotos.map((file, idx) => (
                    <div key={idx} className="relative group">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`After ${idx + 1}`}
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(idx, "after")}
                        className="absolute top-1 right-1 bg-background/80 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        data-testid={`button-remove-after-${idx}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>

          <div className="space-y-2 mt-4">
            <Label htmlFor="completion-notes">Completion Notes (Optional)</Label>
            <Textarea
              id="completion-notes"
              value={completionNotes}
              onChange={(e) => setCompletionNotes(e.target.value)}
              placeholder="Any notes about the job..."
              className="resize-none"
              data-testid="input-completion-notes"
            />
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setCompleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCompleteSubmit} 
              disabled={completeJobMutation.isPending || uploadingPhotos} 
              data-testid="button-confirm-complete"
            >
              {completeJobMutation.isPending || uploadingPhotos ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {uploadingPhotos ? "Uploading Photos..." : "Processing..."}
                </>
              ) : (
                "Complete & Generate Invoice"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
