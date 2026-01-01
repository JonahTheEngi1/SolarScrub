import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  PRICING, 
  ADDONS, 
  PLAN_TYPES, 
  ADDON_TYPES,
  calculatePrice,
  type PlanType, 
  type AddonType 
} from "@shared/schema";
import { Check, ArrowLeft, ArrowRight, Loader2 } from "lucide-react";

const bookingSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  address: z.string().min(1, "Address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  zipCode: z.string().min(5, "Valid zip code is required"),
  panelCount: z.coerce.number().min(0, "Panel count must be 0 or more"),
  planType: z.enum(PLAN_TYPES),
  addons: z.array(z.enum(ADDON_TYPES)).default([]),
  preferredDate: z.string().optional(),
  preferredTime: z.string().optional(),
  notes: z.string().optional(),
});

type BookingFormData = z.infer<typeof bookingSchema>;

interface BookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPlan?: PlanType | null;
}

const steps = ["Select Plan", "Your System", "Contact Info", "Schedule"];

const planInfo = {
  basic: { name: PRICING.basic.name, price: "$129", panelRange: "Any size" },
  deep: { name: PRICING.deep.name, price: "$159-199", panelRange: "1-35 panels" },
  large: { name: PRICING.large.name, price: "$199-289", panelRange: "35-60 panels" },
  commercial: { name: PRICING.commercial.name, price: "$289-399+", panelRange: "60+ panels" },
};

export function BookingDialog({ open, onOpenChange, initialPlan }: BookingDialogProps) {
  const [step, setStep] = useState(0);
  const [selectedAddons, setSelectedAddons] = useState<AddonType[]>([]);
  const [unknownPanelCount, setUnknownPanelCount] = useState(false);
  const { toast } = useToast();

  const form = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      panelCount: 10,
      planType: initialPlan ?? "basic",
      addons: [],
      preferredDate: "",
      preferredTime: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (initialPlan && open) {
      form.setValue("planType", initialPlan);
      setStep(1);
    }
  }, [initialPlan, open]);

  useEffect(() => {
    if (!open) {
      setStep(0);
      setSelectedAddons([]);
      setUnknownPanelCount(false);
      form.reset();
    }
  }, [open]);

  const planType = form.watch("planType");
  const panelCount = form.watch("panelCount");

  const estimatedPrice = calculatePrice(planType, panelCount, selectedAddons);

  const createLeadMutation = useMutation({
    mutationFn: async (data: BookingFormData) => {
      const response = await apiRequest("POST", "/api/leads", {
        ...data,
        estimatedPrice: estimatedPrice.toString(),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Request Submitted!",
        description: "We'll contact you within 24 hours to confirm your appointment.",
      });
      onOpenChange(false);
      form.reset();
      setStep(0);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit request. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleNext = async () => {
    let fieldsToValidate: (keyof BookingFormData)[] = [];
    
    if (step === 0) {
      fieldsToValidate = ["planType"];
    } else if (step === 1) {
      // Skip panelCount validation if user doesn't know their panel count
      if (!unknownPanelCount) {
        fieldsToValidate = ["panelCount"];
      }
    } else if (step === 2) {
      fieldsToValidate = ["firstName", "lastName", "email", "phone", "address", "city", "state", "zipCode"];
    }

    const isValid = fieldsToValidate.length === 0 || await form.trigger(fieldsToValidate);
    if (isValid) {
      setStep(step + 1);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Always prevent default - never submit via form onSubmit
  };

  const handleFinalSubmit = async () => {
    // Get all fields except panelCount if unknown
    const fieldsToValidate: (keyof BookingFormData)[] = [
      "planType", "firstName", "lastName", "email", "phone", 
      "address", "city", "state", "zipCode"
    ];
    if (!unknownPanelCount) {
      fieldsToValidate.push("panelCount");
    }
    
    const isValid = await form.trigger(fieldsToValidate);
    if (isValid) {
      const data = form.getValues();
      createLeadMutation.mutate({ 
        ...data, 
        addons: selectedAddons,
        panelCount: unknownPanelCount ? 0 : data.panelCount,
        notes: unknownPanelCount 
          ? `${data.notes || ""}\n[Customer unsure of panel count - requires technician quote]`.trim()
          : data.notes,
      });
    }
  };

  const toggleAddon = useCallback((addon: AddonType) => {
    setSelectedAddons(prev => 
      prev.includes(addon) 
        ? prev.filter(a => a !== addon) 
        : [...prev, addon]
    );
  }, []);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Get Your Free Quote</DialogTitle>
          <DialogDescription>
            Complete the form below and we'll get back to you within 24 hours.
          </DialogDescription>
        </DialogHeader>

        {/* Progress Steps */}
        <div className="flex items-center justify-between mb-6">
          {steps.map((stepName, index) => (
            <div key={index} className="flex items-center">
              <div className={`flex items-center justify-center h-8 w-8 rounded-full text-sm font-medium ${
                index < step 
                  ? "bg-primary text-primary-foreground" 
                  : index === step 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted text-muted-foreground"
              }`}>
                {index < step ? <Check className="h-4 w-4" /> : index + 1}
              </div>
              <span className={`ml-2 text-sm hidden sm:inline ${index === step ? "font-medium" : "text-muted-foreground"}`}>
                {stepName}
              </span>
              {index < steps.length - 1 && (
                <div className={`h-0.5 w-8 mx-2 ${index < step ? "bg-primary" : "bg-muted"}`} />
              )}
            </div>
          ))}
        </div>

        <Form {...form}>
          <form onSubmit={handleFormSubmit}>
            {/* Step 1: Select Plan */}
            {step === 0 && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  {PLAN_TYPES.map((type) => (
                    <Card 
                      key={type}
                      className={`cursor-pointer transition-all hover-elevate ${
                        planType === type ? "border-primary bg-primary/5" : ""
                      }`}
                      onClick={() => form.setValue("planType", type)}
                      data-testid={`card-plan-${type}`}
                    >
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h3 className="font-semibold">{planInfo[type].name}</h3>
                          {planType === type && (
                            <Badge variant="default" className="flex-shrink-0">Selected</Badge>
                          )}
                        </div>
                        <p className="text-2xl font-bold mb-1">{planInfo[type].price}</p>
                        <p className="text-sm text-muted-foreground">{planInfo[type].panelRange}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: System Info */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <FormField
                    control={form.control}
                    name="panelCount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Solar Panels</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min={1} 
                            {...field} 
                            disabled={unknownPanelCount}
                            className={unknownPanelCount ? "opacity-50" : ""}
                            data-testid="input-panel-count"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant={unknownPanelCount ? "default" : "outline"}
                    size="sm"
                    onClick={() => setUnknownPanelCount(!unknownPanelCount)}
                    data-testid="button-unknown-panel-count"
                  >
                    {unknownPanelCount ? <Check className="mr-2 h-4 w-4" /> : null}
                    I don't know how many panels I have
                  </Button>
                </div>

                <div>
                  <Label className="mb-3 block">Add-on Services (Optional)</Label>
                  <div className="space-y-3">
                    {ADDON_TYPES.map((addon) => {
                      const isSelected = selectedAddons.includes(addon);
                      return (
                        <button
                          key={addon}
                          type="button"
                          className={`w-full text-left rounded-md border p-4 transition-colors ${
                            isSelected 
                              ? "border-primary bg-primary/5" 
                              : "border-border hover:bg-muted/50"
                          }`}
                          onClick={() => toggleAddon(addon)}
                          data-testid={`card-addon-${addon}`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`h-5 w-5 rounded-sm border flex items-center justify-center ${
                              isSelected ? "bg-primary border-primary" : "border-muted-foreground"
                            }`}>
                              {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium">{ADDONS[addon].name}</h4>
                              <p className="text-sm text-muted-foreground">{ADDONS[addon].description}</p>
                            </div>
                            <Badge variant="secondary">+${ADDONS[addon].price}</Badge>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Card className="bg-primary/5 border-primary/20">
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-muted-foreground">Estimated Total</span>
                      <span className="text-2xl font-bold">
                        {unknownPanelCount ? "$129" : `$${estimatedPrice}`}
                      </span>
                    </div>
                    {unknownPanelCount && (
                      <p className="text-sm text-muted-foreground mt-2">
                        Price shown is our basic cleaning rate. Since you're unsure about your panel count, 
                        a technician will reach out to confirm your final price.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Step 3: Contact Info */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-first-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-last-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} data-testid="input-email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input type="tel" {...field} data-testid="input-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Service Address</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-address" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-city" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-state" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="zipCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Zip Code</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-zip" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            )}

            {/* Step 4: Schedule */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="preferredDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preferred Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-date" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="preferredTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preferred Time</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-time">
                              <SelectValue placeholder="Select time" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="morning">Morning (8am - 12pm)</SelectItem>
                            <SelectItem value="afternoon">Afternoon (12pm - 5pm)</SelectItem>
                            <SelectItem value="flexible">Flexible</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Additional Notes (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Any special instructions or access information..."
                          className="resize-none"
                          {...field}
                          data-testid="input-notes"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Summary */}
                <Card className="bg-muted/50">
                  <CardContent className="py-4 space-y-2">
                    <h4 className="font-semibold mb-3">Order Summary</h4>
                    <div className="flex justify-between text-sm">
                      <span>{planInfo[planType].name}</span>
                      <span>{unknownPanelCount ? "$129" : `$${calculatePrice(planType, panelCount, [])}`}</span>
                    </div>
                    {selectedAddons.map((addon) => (
                      <div key={addon} className="flex justify-between text-sm">
                        <span>{ADDONS[addon].name}</span>
                        <span>+${ADDONS[addon].price}</span>
                      </div>
                    ))}
                    <div className="border-t pt-2 mt-2 flex justify-between font-semibold">
                      <span>Estimated Total</span>
                      <span>{unknownPanelCount ? "$129" : `$${estimatedPrice}`}</span>
                    </div>
                    {unknownPanelCount && (
                      <p className="text-sm text-muted-foreground mt-3 pt-3 border-t">
                        Amount is subject to change since you're unsure about the number of panels you have. 
                        A technician will reach out to you as soon as possible with your confirmed price.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between gap-4 mt-6 pt-4 border-t">
              {step > 0 ? (
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setStep(step - 1)}
                  data-testid="button-back"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
              ) : (
                <div />
              )}
              
              {step < steps.length - 1 ? (
                <Button type="button" onClick={handleNext} data-testid="button-next">
                  Next
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button 
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={createLeadMutation.isPending}
                  data-testid="button-submit"
                >
                  {createLeadMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Request"
                  )}
                </Button>
              )}
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
