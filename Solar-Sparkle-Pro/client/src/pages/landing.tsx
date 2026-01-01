import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ThemeToggle } from "@/components/theme-toggle";
import { BookingDialog } from "@/components/booking-dialog";
import { 
  Sparkles, 
  Shield, 
  TrendingUp, 
  Leaf, 
  Check, 
  Phone, 
  Mail, 
  MapPin,
  Sun,
  Zap,
  Calendar,
  Camera,
  ClipboardCheck,
  Truck
} from "lucide-react";
import { PRICING, ADDONS, type PlanType } from "@shared/schema";
import heroImage from "@assets/generated_images/solar_panel_hero_image.png";

const benefits = [
  {
    icon: TrendingUp,
    title: "Maximize Energy Output",
    description: "Clean panels produce 15-25% more electricity than dirty ones, putting money back in your pocket.",
    stat: "25%",
    statLabel: "More Power"
  },
  {
    icon: Shield,
    title: "Protect Your Investment",
    description: "Regular cleaning prevents permanent damage from debris, bird droppings, and mineral deposits.",
    stat: "20+",
    statLabel: "Years Extended"
  },
  {
    icon: Sparkles,
    title: "Maintain Your Warranty",
    description: "Many manufacturers require regular maintenance to keep your warranty valid.",
    stat: "100%",
    statLabel: "Coverage Kept"
  },
  {
    icon: Leaf,
    title: "Environmental Impact",
    description: "Optimally performing panels maximize clean energy production, reducing your carbon footprint.",
    stat: "2.5T",
    statLabel: "CO2 Offset/Year"
  }
];

const processSteps = [
  { icon: Calendar, title: "Schedule", description: "Book online or call us for a convenient appointment" },
  { icon: Truck, title: "We Arrive", description: "Our certified technicians come with all equipment" },
  { icon: Sparkles, title: "Clean", description: "Gentle yet thorough cleaning of every panel" },
  { icon: ClipboardCheck, title: "Inspect", description: "Full system inspection and performance check" },
  { icon: Camera, title: "Document", description: "Before/after photos for your records" },
];

const faqs = [
  {
    question: "How often should I have my solar panels cleaned?",
    answer: "We recommend cleaning your panels 2-4 times per year, depending on your location. Areas with more dust, pollen, or bird activity may need more frequent cleaning."
  },
  {
    question: "Will cleaning damage my solar panels?",
    answer: "Absolutely not. We use gentle, specialized equipment and advanced reverse osmosis filters connected to your residential garden hose. This filtration system removes all impurities from the water, ensuring a spot-free, streak-free clean without any risk of damage or scratching to your panels."
  },
  {
    question: "Will you use my water?",
    answer: "Yes, we connect our advanced reverse osmosis filtration system to your outdoor garden hose. This allows us to filter the water on-site, removing minerals and impurities that could leave spots or residue on your panels. The amount of water used is minimal and comparable to running your hose for about 15-30 minutes."
  },
  {
    question: "Do you work in rainy weather?",
    answer: "We reschedule if there's rain forecasted. Clean panels need dry conditions to ensure the best results and safety for our technicians."
  },
  {
    question: "How long does a cleaning take?",
    answer: "A typical residential system (10-30 panels) takes about 30-60 minutes. Larger systems or those needing deep cleaning may take longer."
  },
  {
    question: "Are you insured and licensed?",
    answer: "Yes! We are fully licensed and carry comprehensive liability insurance for your peace of mind."
  }
];

const pricingPlans = [
  {
    type: "basic" as PlanType,
    name: PRICING.basic.name,
    price: "$129",
    priceNote: "Flat rate",
    description: PRICING.basic.description,
    features: [
      "Professional rinse",
      "Gentle hand scrub",
      "Squeegee finish",
      "Before/after photos",
      "Service report"
    ],
    popular: false
  },
  {
    type: "deep" as PlanType,
    name: PRICING.deep.name,
    price: "$159-199",
    priceNote: "1-35 panels",
    description: PRICING.deep.description,
    features: [
      "Everything in Basic",
      "Mineral deposit removal",
      "Panel inspection",
      "Connection check",
      "Performance report"
    ],
    popular: true
  },
  {
    type: "large" as PlanType,
    name: PRICING.large.name,
    price: "$199-289",
    priceNote: "35-60 panels",
    description: PRICING.large.description,
    features: [
      "All Premium services",
      "Multi-array cleaning",
      "Full system inspection",
      "Detailed documentation",
      "Priority scheduling"
    ],
    popular: false
  },
  {
    type: "commercial" as PlanType,
    name: PRICING.commercial.name,
    price: "$289-399+",
    priceNote: "60+ panels",
    description: PRICING.commercial.description,
    features: [
      "All Large System services",
      "Commercial-grade cleaning",
      "Maintenance contracts",
      "Flexible scheduling",
      "Volume discounts"
    ],
    popular: false
  }
];

export default function Landing() {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanType | null>(null);

  const handleSelectPlan = (planType: PlanType) => {
    setSelectedPlan(planType);
    setBookingOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 h-16">
            <div className="flex items-center gap-2">
              <Sun className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold tracking-tight">Eco Scrub</span>
            </div>
            <div className="hidden md:flex items-center gap-6">
              <a href="#benefits" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-benefits">Benefits</a>
              <a href="#pricing" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-pricing">Pricing</a>
              <a href="#process" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-process">Process</a>
              <a href="#faq" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-faq">FAQ</a>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link href="/admin">
                <Button variant="ghost" size="sm" data-testid="link-admin">Admin</Button>
              </Link>
              <Button onClick={() => setBookingOpen(true)} data-testid="button-get-quote">Get Quote</Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-16">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${heroImage})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70" />
        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center text-white py-20">
          <Badge variant="secondary" className="mb-6 bg-white/10 text-white border-white/20">
            Professional Solar Panel Cleaning
          </Badge>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6">
            Keep Your Solar Investment{" "}
            <span className="text-primary">Performing at Peak</span>
          </h1>
          <p className="text-lg md:text-xl text-white/80 mb-8 max-w-2xl mx-auto">
            Dirty panels lose up to 25% efficiency. Our professional cleaning service maximizes your energy production and protects your investment.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
            <Button size="lg" onClick={() => setBookingOpen(true)} className="text-lg px-8" data-testid="button-hero-quote">
              Get Your Free Quote
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8 bg-white/10 border-white/30 text-white hover:bg-white/20" data-testid="button-hero-call">
              <Phone className="mr-2 h-5 w-5" />
              (555) 123-4567
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-white/70">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span>Licensed & Insured</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <span>5000+ Panels Cleaned</span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              <span>98% Customer Satisfaction</span>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 md:py-28 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">Why Clean Your Panels</Badge>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              The Benefits of Regular Cleaning
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Solar panels are exposed to the elements 24/7. Regular maintenance keeps them running at peak efficiency.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map((benefit, index) => (
              <Card key={index} className="relative overflow-visible">
                <CardHeader>
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <benefit.icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{benefit.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm mb-4">{benefit.description}</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-primary">{benefit.stat}</span>
                    <span className="text-sm text-muted-foreground">{benefit.statLabel}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Process Section */}
      <section id="process" className="py-20 md:py-28 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">Our Process</Badge>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              How We Work
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              A simple, professional process from booking to completion.
            </p>
          </div>
          <div className="grid md:grid-cols-5 gap-4">
            {processSteps.map((step, index) => (
              <div key={index} className="relative">
                <Card className="text-center h-full">
                  <CardContent className="pt-6">
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <step.icon className="h-7 w-7 text-primary" />
                    </div>
                    <div className="text-xs text-muted-foreground mb-2">Step {index + 1}</div>
                    <h3 className="font-semibold mb-2">{step.title}</h3>
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                  </CardContent>
                </Card>
                {index < processSteps.length - 1 && (
                  <div className="hidden md:block absolute top-1/2 -right-2 transform -translate-y-1/2 z-10">
                    <Zap className="h-4 w-4 text-primary" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 md:py-28 bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">Transparent Pricing</Badge>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Simple, Honest Pricing
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Choose the service that fits your needs. No hidden fees, no surprises.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {pricingPlans.map((plan) => (
              <Card 
                key={plan.type} 
                className={`relative overflow-visible flex flex-col ${plan.popular ? "border-primary" : ""}`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground">Most Popular</Badge>
                  </div>
                )}
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                  <CardDescription>{plan.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <div className="mb-4">
                    <span className="text-3xl font-bold">{plan.price}</span>
                    <span className="text-muted-foreground text-sm ml-2">{plan.priceNote}</span>
                  </div>
                  <ul className="space-y-2">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  <Button 
                    className="w-full" 
                    variant={plan.popular ? "default" : "outline"}
                    onClick={() => handleSelectPlan(plan.type)}
                    data-testid={`button-select-${plan.type}`}
                  >
                    Select Plan
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>

          {/* Add-ons */}
          <div className="max-w-2xl mx-auto">
            <h3 className="text-lg font-semibold text-center mb-4">Available Add-ons</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <Card>
                <CardContent className="flex items-center gap-4 pt-6">
                  <div className="h-10 w-10 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
                    <Shield className="h-5 w-5 text-accent-foreground" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium">{ADDONS.birdProofing.name}</h4>
                    <p className="text-sm text-muted-foreground">{ADDONS.birdProofing.description}</p>
                  </div>
                  <Badge variant="secondary">+${ADDONS.birdProofing.price}</Badge>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="flex items-center gap-4 pt-6">
                  <div className="h-10 w-10 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
                    <Leaf className="h-5 w-5 text-accent-foreground" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium">{ADDONS.debrisCleaning.name}</h4>
                    <p className="text-sm text-muted-foreground">{ADDONS.debrisCleaning.description}</p>
                  </div>
                  <Badge variant="secondary">+${ADDONS.debrisCleaning.price}</Badge>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 md:py-28 bg-muted/50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4">FAQ</Badge>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Frequently Asked Questions
            </h2>
          </div>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-left" data-testid={`faq-trigger-${index}`}>
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 md:py-28 bg-primary text-primary-foreground">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Ready to Maximize Your Solar Investment?
          </h2>
          <p className="text-lg opacity-90 mb-8 max-w-2xl mx-auto">
            Get a free quote today and see how clean panels can boost your energy production.
          </p>
          <Button 
            size="lg" 
            variant="secondary" 
            onClick={() => setBookingOpen(true)}
            className="text-lg px-8"
            data-testid="button-cta-quote"
          >
            Get Your Free Quote
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 bg-card border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Sun className="h-6 w-6 text-primary" />
                <span className="text-lg font-bold">Eco Scrub</span>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Professional solar panel cleaning and maintenance services.
              </p>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Shield className="h-4 w-4" />
                <span>Licensed & Insured</span>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Services</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>Basic Cleaning</li>
                <li>Deep Clean + Treatment</li>
                <li>Large Systems</li>
                <li>Commercial</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#benefits" className="hover:text-foreground transition-colors">Benefits</a></li>
                <li><a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a></li>
                <li><a href="#process" className="hover:text-foreground transition-colors">Our Process</a></li>
                <li><a href="#faq" className="hover:text-foreground transition-colors">FAQ</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Contact</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  <span>(555) 123-4567</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  <span>info@ecoscrub.com</span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  <span>Serving All Local Areas</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t mt-12 pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; {new Date().getFullYear()} Eco Scrub. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Booking Dialog */}
      <BookingDialog 
        open={bookingOpen} 
        onOpenChange={setBookingOpen}
        initialPlan={selectedPlan}
      />
    </div>
  );
}
