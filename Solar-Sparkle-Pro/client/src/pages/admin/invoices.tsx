import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { FileText, DollarSign, CheckCircle, Loader2, Camera, ExternalLink, Image as ImageIcon } from "lucide-react";
import type { Invoice, Customer, Job } from "@shared/schema";
import { PRICING, ADDONS, type AddonType } from "@shared/schema";
import { format } from "date-fns";

const planNames: Record<string, string> = {
  basic: PRICING.basic.name,
  deep: PRICING.deep.name,
  large: PRICING.large.name,
  commercial: PRICING.commercial.name,
};

export default function InvoicesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: invoices, isLoading: invoicesLoading } = useQuery<Invoice[]>({
    queryKey: ["/api/invoices"],
  });

  const { data: customers } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const { data: jobs } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  const markAsPaidMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      const response = await apiRequest("POST", `/api/invoices/${invoiceId}/pay`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      toast({ title: "Invoice Paid", description: "Invoice has been marked as paid." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to mark invoice as paid.", variant: "destructive" });
    },
  });

  const getCustomer = (customerId: string) => {
    return customers?.find(c => c.id === customerId);
  };

  const getJob = (jobId: string) => {
    return jobs?.find(j => j.id === jobId);
  };

  const handleInvoiceClick = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setDialogOpen(true);
  };

  const openInvoicePDF = (invoiceId: string) => {
    window.open(`/api/invoices/${invoiceId}/pdf`, "_blank");
  };

  const totalRevenue = invoices?.reduce((sum, inv) => sum + parseFloat(inv.amount), 0) ?? 0;
  const paidInvoices = invoices?.filter(i => i.status === "paid") ?? [];
  const pendingInvoices = invoices?.filter(i => i.status === "pending") ?? [];

  const selectedJob = selectedInvoice ? getJob(selectedInvoice.jobId) : null;
  const selectedCustomer = selectedInvoice ? getCustomer(selectedInvoice.customerId) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Invoices</h1>
        <p className="text-muted-foreground">View and manage all generated invoices.</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Invoices
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{invoices?.length ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Revenue
            </CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending
            </CardTitle>
            <DollarSign className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingInvoices.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Invoices Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Invoices</CardTitle>
        </CardHeader>
        <CardContent>
          {invoicesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : !invoices || invoices.length === 0 ? (
            <div className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No invoices yet</p>
              <p className="text-sm text-muted-foreground mt-1">Complete jobs to generate invoices</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => {
                  const customer = getCustomer(invoice.customerId);
                  const job = getJob(invoice.jobId);

                  return (
                    <TableRow 
                      key={invoice.id} 
                      data-testid={`invoice-row-${invoice.id}`}
                      className="cursor-pointer hover-elevate"
                      onClick={() => handleInvoiceClick(invoice)}
                    >
                      <TableCell className="font-medium">
                        {invoice.invoiceNumber}
                      </TableCell>
                      <TableCell>
                        {customer ? `${customer.firstName} ${customer.lastName}` : "Unknown"}
                      </TableCell>
                      <TableCell>
                        {job ? planNames[job.planType] : "Unknown"}
                      </TableCell>
                      <TableCell className="font-semibold">
                        ${parseFloat(invoice.amount).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant={invoice.status === "paid" ? "default" : "secondary"}>
                          {invoice.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(invoice.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        {invoice.status === "pending" ? (
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              markAsPaidMutation.mutate(invoice.id);
                            }}
                            disabled={markAsPaidMutation.isPending}
                            data-testid={`button-mark-paid-${invoice.id}`}
                          >
                            {markAsPaidMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Mark Paid
                              </>
                            )}
                          </Button>
                        ) : (
                          <span className="text-sm text-muted-foreground">Paid</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Invoice Details Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
            <DialogDescription>
              {selectedInvoice?.invoiceNumber} - {selectedCustomer && `${selectedCustomer.firstName} ${selectedCustomer.lastName}`}
            </DialogDescription>
          </DialogHeader>

          {selectedInvoice && selectedJob && selectedCustomer && (
            <div className="space-y-6">
              {/* Invoice Info */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Invoice Number</p>
                  <p className="font-medium">{selectedInvoice.invoiceNumber}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Amount</p>
                  <p className="font-medium text-lg">${parseFloat(selectedInvoice.amount).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Customer</p>
                  <p className="font-medium">{selectedCustomer.firstName} {selectedCustomer.lastName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <Badge variant={selectedInvoice.status === "paid" ? "default" : "secondary"}>
                    {selectedInvoice.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-muted-foreground">Service</p>
                  <p className="font-medium">{planNames[selectedJob.planType]}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="font-medium">{format(new Date(selectedInvoice.createdAt), "MMM d, yyyy")}</p>
                </div>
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

              {/* View Invoice Button */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div>
                    <p className="font-medium">View Full Invoice</p>
                    <p className="text-sm text-muted-foreground">
                      Open invoice in new tab for printing or download
                    </p>
                  </div>
                  <Button
                    onClick={() => openInvoicePDF(selectedInvoice.id)}
                    data-testid={`button-view-invoice-pdf-${selectedInvoice.id}`}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View Invoice
                  </Button>
                </div>
              </div>

              {/* Photos */}
              {(selectedJob.beforePhotos?.length || selectedJob.afterPhotos?.length) ? (
                <div className="border-t pt-4">
                  <Tabs defaultValue="before" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="before" data-testid="tab-invoice-before">
                        <Camera className="h-4 w-4 mr-2" />
                        Before Photos ({selectedJob.beforePhotos?.length || 0})
                      </TabsTrigger>
                      <TabsTrigger value="after" data-testid="tab-invoice-after">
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

              {/* Mark as Paid button in dialog */}
              {selectedInvoice.status === "pending" && (
                <div className="border-t pt-4">
                  <Button
                    className="w-full"
                    onClick={() => {
                      markAsPaidMutation.mutate(selectedInvoice.id);
                      setDialogOpen(false);
                    }}
                    disabled={markAsPaidMutation.isPending}
                    data-testid="button-dialog-mark-paid"
                  >
                    {markAsPaidMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    )}
                    Mark as Paid
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
