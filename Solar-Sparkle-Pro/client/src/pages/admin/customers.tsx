import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  FileText,
  ChevronRight,
  Camera,
  Image as ImageIcon,
  ExternalLink,
  Download
} from "lucide-react";
import type { Customer, Job, Invoice } from "@shared/schema";
import { PRICING, ADDONS, type AddonType } from "@shared/schema";
import { format } from "date-fns";

const planNames: Record<string, string> = {
  basic: PRICING.basic.name,
  deep: PRICING.deep.name,
  large: PRICING.large.name,
  commercial: PRICING.commercial.name,
};

export default function CustomersPage() {
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [jobDialogOpen, setJobDialogOpen] = useState(false);

  const { data: customers, isLoading: customersLoading } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const { data: jobs } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  const { data: invoices } = useQuery<Invoice[]>({
    queryKey: ["/api/invoices"],
  });

  const getCustomerJobs = (customerId: string) => {
    return jobs?.filter(j => j.customerId === customerId) ?? [];
  };

  const getCustomerInvoices = (customerId: string) => {
    return invoices?.filter(i => i.customerId === customerId) ?? [];
  };

  const getInvoiceForJob = (jobId: string) => {
    return invoices?.find(i => i.jobId === jobId);
  };

  const handleViewJobDetails = (job: Job, customer: Customer) => {
    setSelectedJob(job);
    setSelectedCustomer(customer);
    setJobDialogOpen(true);
  };

  const openInvoicePDF = (invoiceId: string) => {
    window.open(`/api/invoices/${invoiceId}/pdf`, "_blank");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
        <p className="text-muted-foreground">View and manage your customer database.</p>
      </div>

      {customersLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-64" />)}
        </div>
      ) : !customers || customers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <User className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No customers yet</p>
            <p className="text-sm text-muted-foreground mt-1">Verify leads to create customers</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {customers.map((customer) => {
            const customerJobs = getCustomerJobs(customer.id);
            const customerInvoices = getCustomerInvoices(customer.id);
            const completedJobs = customerJobs.filter(j => j.status === "completed");
            const totalSpent = customerInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0);

            return (
              <Card key={customer.id} data-testid={`customer-card-${customer.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg">
                      {customer.firstName} {customer.lastName}
                    </CardTitle>
                    <Badge variant="outline">{customer.panelCount} panels</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm mb-4">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{customer.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4 flex-shrink-0" />
                      <span>{customer.phone}</span>
                    </div>
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4 flex-shrink-0 mt-0.5" />
                      <span>{customer.address}, {customer.city}, {customer.state} {customer.zipCode}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                    <div>
                      <div className="flex items-center gap-1 text-muted-foreground mb-1">
                        <Calendar className="h-3 w-3" />
                        <span className="text-xs">Jobs</span>
                      </div>
                      <div className="font-semibold">{completedJobs.length} completed</div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1 text-muted-foreground mb-1">
                        <FileText className="h-3 w-3" />
                        <span className="text-xs">Total Spent</span>
                      </div>
                      <div className="font-semibold">${totalSpent.toLocaleString()}</div>
                    </div>
                  </div>

                  {customer.notes && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium">Notes:</span> {customer.notes}
                      </p>
                    </div>
                  )}

                  {customerJobs.length > 0 && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-xs font-medium text-muted-foreground mb-2">Recent Jobs</p>
                      <div className="space-y-2">
                        {customerJobs.slice(0, 3).map((job) => (
                          <button
                            key={job.id}
                            onClick={() => handleViewJobDetails(job, customer)}
                            className="w-full flex items-center justify-between p-2 rounded-lg text-left text-sm hover:bg-muted transition-colors"
                            data-testid={`button-job-${job.id}`}
                          >
                            <div className="flex items-center gap-2">
                              <Badge variant={job.status === "completed" ? "default" : "secondary"} className="text-xs">
                                {job.status.replace("_", " ")}
                              </Badge>
                              <span>{planNames[job.planType]}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <span className="text-xs">{job.scheduledDate}</span>
                              <ChevronRight className="h-4 w-4" />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-4 text-xs text-muted-foreground">
                    Customer since {format(new Date(customer.createdAt), "MMM d, yyyy")}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Job Details Dialog */}
      <Dialog open={jobDialogOpen} onOpenChange={setJobDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Job Details</DialogTitle>
            <DialogDescription>
              {selectedCustomer && `${selectedCustomer.firstName} ${selectedCustomer.lastName}`} - {selectedJob && planNames[selectedJob.planType]}
            </DialogDescription>
          </DialogHeader>

          {selectedJob && selectedCustomer && (
            <div className="space-y-6">
              {/* Job Info */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Service</p>
                  <p className="font-medium">{planNames[selectedJob.planType]}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Amount</p>
                  <p className="font-medium">${selectedJob.price}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Scheduled Date</p>
                  <p className="font-medium">{selectedJob.scheduledDate}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <Badge variant={selectedJob.status === "completed" ? "default" : "secondary"}>
                    {selectedJob.status.replace("_", " ")}
                  </Badge>
                </div>
                {selectedJob.completedAt && (
                  <div>
                    <p className="text-muted-foreground">Completed</p>
                    <p className="font-medium">{format(new Date(selectedJob.completedAt), "MMM d, yyyy")}</p>
                  </div>
                )}
                {selectedJob.addons && selectedJob.addons.length > 0 && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground mb-1">Add-ons</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedJob.addons.map((addon) => (
                        <Badge key={addon} variant="outline" className="text-xs">
                          {ADDONS[addon as AddonType]?.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {selectedJob.notes && (
                <div className="border-t pt-4">
                  <p className="text-sm text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm">{selectedJob.notes}</p>
                </div>
              )}

              {/* Photos */}
              {(selectedJob.beforePhotos?.length || selectedJob.afterPhotos?.length) ? (
                <div className="border-t pt-4">
                  <Tabs defaultValue="before" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="before" data-testid="tab-view-before">
                        <Camera className="h-4 w-4 mr-2" />
                        Before Photos ({selectedJob.beforePhotos?.length || 0})
                      </TabsTrigger>
                      <TabsTrigger value="after" data-testid="tab-view-after">
                        <Camera className="h-4 w-4 mr-2" />
                        After Photos ({selectedJob.afterPhotos?.length || 0})
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="before" className="mt-4">
                      {selectedJob.beforePhotos && selectedJob.beforePhotos.length > 0 ? (
                        <div className="grid grid-cols-3 gap-2">
                          {selectedJob.beforePhotos.map((photo, idx) => (
                            <a
                              key={idx}
                              href={photo}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block"
                            >
                              <img
                                src={photo}
                                alt={`Before ${idx + 1}`}
                                className="w-full h-32 object-cover rounded-lg hover:opacity-80 transition-opacity"
                              />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <ImageIcon className="h-8 w-8 mx-auto mb-2" />
                          <p className="text-sm">No before photos uploaded</p>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="after" className="mt-4">
                      {selectedJob.afterPhotos && selectedJob.afterPhotos.length > 0 ? (
                        <div className="grid grid-cols-3 gap-2">
                          {selectedJob.afterPhotos.map((photo, idx) => (
                            <a
                              key={idx}
                              href={photo}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block"
                            >
                              <img
                                src={photo}
                                alt={`After ${idx + 1}`}
                                className="w-full h-32 object-cover rounded-lg hover:opacity-80 transition-opacity"
                              />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <ImageIcon className="h-8 w-8 mx-auto mb-2" />
                          <p className="text-sm">No after photos uploaded</p>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </div>
              ) : (
                <div className="border-t pt-4">
                  <div className="text-center py-8 text-muted-foreground">
                    <Camera className="h-8 w-8 mx-auto mb-2" />
                    <p className="text-sm">No photos uploaded for this job</p>
                  </div>
                </div>
              )}

              {/* Invoice */}
              {selectedJob.status === "completed" && (
                <div className="border-t pt-4">
                  {(() => {
                    const invoice = getInvoiceForJob(selectedJob.id);
                    if (invoice) {
                      return (
                        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                          <div>
                            <p className="font-medium">Invoice {invoice.invoiceNumber}</p>
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(invoice.createdAt), "MMM d, yyyy")} - 
                              <Badge variant={invoice.status === "paid" ? "default" : "secondary"} className="ml-2 text-xs">
                                {invoice.status}
                              </Badge>
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            onClick={() => openInvoicePDF(invoice.id)}
                            data-testid={`button-view-invoice-${invoice.id}`}
                          >
                            <ExternalLink className="h-4 w-4 mr-2" />
                            View Invoice
                          </Button>
                        </div>
                      );
                    }
                    return (
                      <div className="text-center py-4 text-muted-foreground">
                        <FileText className="h-8 w-8 mx-auto mb-2" />
                        <p className="text-sm">No invoice generated yet</p>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
