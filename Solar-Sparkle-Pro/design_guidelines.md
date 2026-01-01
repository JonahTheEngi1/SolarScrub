# Eco Scrub Design Guidelines

## Design Approach
**Reference-Based**: Drawing inspiration from Tesla (clean energy aesthetic), Airbnb (trust-building service marketplace), and Linear (modern dashboard clarity). The design should convey professionalism, environmental consciousness, and technological sophistication.

## Core Design Principles
1. **Trust First**: Use authentic imagery, clear pricing, and social proof to build credibility
2. **Environmental Alignment**: Clean, bright aesthetic reflecting solar energy and sustainability
3. **Conversion-Focused**: Clear CTAs and friction-free booking experience
4. **Dashboard Clarity**: Admin panel prioritizes efficiency and quick information scanning

## Typography
- **Primary Font**: Inter (Google Fonts) - all weights 400-700
- **Headings**: 700 weight, tight tracking (-0.02em)
- **Body**: 400-500 weight, comfortable line-height (1.6)
- **Hierarchy**: Hero (text-5xl to text-7xl), Section Headings (text-3xl to text-4xl), Body (text-base to text-lg), Captions (text-sm)

## Layout System
**Spacing Primitives**: Use Tailwind units of 4, 6, 8, 12, 16, 20, 24 (e.g., p-4, gap-8, my-16, py-24)
- **Container**: max-w-7xl for main content, max-w-6xl for pricing sections
- **Section Padding**: py-16 md:py-24 for desktop, py-12 for mobile
- **Grid Systems**: 2-column layouts for features, 4-column for pricing tiers, asymmetric layouts for content variety

## Public Website Structure

### Hero Section (Full viewport height)
- Large hero image showcasing pristine solar panels against blue sky
- Overlay headline: "Keep Your Solar Investment Performing at Peak Efficiency"
- Subheading emphasizing ROI benefits
- Primary CTA: "Get Your Free Quote" (prominent, blurred background button)
- Trust indicators below: "Licensed & Insured • 5000+ Panels Cleaned • 98% Customer Satisfaction"

### Benefits Section (Multi-column grid)
- 3-column layout (desktop) → single column (mobile)
- Icon + Heading + Description cards for each benefit:
  - Maximize Energy Output (15-25% efficiency increase)
  - Extend Panel Lifespan (prevent degradation)
  - Warranty Protection (maintain manufacturer warranties)
  - Environmental Impact (optimal clean energy production)
- Include supporting statistics with large numerical displays

### Before/After Visual Proof
- 2-column comparison showcasing dirty vs. clean panels
- Side-by-side images with slider interaction
- Performance metrics overlay (kW output comparison)

### Service Process Timeline
- Horizontal stepped layout showing: Schedule → Arrival → Cleaning → Inspection → Documentation
- Icons and brief descriptions for each step
- Builds confidence in professional approach

### Pricing Section (Featured prominently)
- 4-card layout for pricing tiers (Basic, Deep Clean, Large Systems, Commercial)
- Each card includes:
  - Tier name and price range
  - Panel count coverage
  - Itemized service list with checkmarks
  - Prominent "Select Plan" button
  - Conditional pricing display (e.g., "Starting at $159 (1-35 panels)")
- Add-ons displayed below as selectable chips/toggles
- Visual hierarchy: Premium plan slightly elevated with subtle border treatment

### Social Proof
- Customer testimonials in 2-column masonry grid
- Include customer name, location, panel count
- Real photos of completed jobs in background grid

### FAQ Accordion
- Single column, expandable sections
- Address common concerns: frequency, weather dependencies, safety, scheduling

### Footer
- Multi-column layout: Company info, Services, Quick Links, Contact
- Newsletter signup: "Solar Maintenance Tips" value proposition
- Certifications/insurance badges
- Social media links

## Booking Flow (Modal/Page)

### Step 1: Plan Selection
- Visual cards matching pricing section design
- Highlighted selection state
- Add-ons as toggleable options below

### Step 2: Panel Information
- Form inputs: Number of panels, System size (kW), Roof accessibility notes
- Dynamic pricing calculator showing real-time total
- Progress indicator (Step 2 of 4)

### Step 3: Contact Information
- Clean form layout: Name, Email, Phone, Address, Preferred Contact Method
- Service address with map preview
- Validation indicators

### Step 4: Scheduling Preferences
- Calendar picker for preferred dates
- Time slot selection (Morning/Afternoon/Flexible)
- Special instructions textarea
- Final pricing summary sidebar

### Confirmation
- Success state with booking reference number
- "What happens next" timeline
- Email confirmation message preview

## Admin Dashboard

### Dashboard Layout
- Left sidebar navigation: Dashboard, Leads, Schedule, Completed Jobs, Settings
- Top bar: Search, Notifications, Admin profile

### Leads Management View
- Tabs: Unverified → Verified → All
- Table/card view toggle
- Each lead card shows: Customer name, Plan selected, Panel count, Submission date, Contact info preview
- Action buttons: "Verify & Schedule" / "Reject" / "Contact Customer"
- Bulk actions for multiple selections

### Schedule View
- Calendar view with day/week/month toggles
- Daily breakdown showing:
  - Time slots with customer name
  - Service type badge (Basic/Deep/Large/Commercial)
  - Address with map link
  - Panel count and special notes
- "Start Job" button changes to "Complete Job" when active
- Drag-and-drop rescheduling capability

### Job Completion Flow
- Photo upload section (before/after)
- Service checklist completion
- Notes/issues field
- "Generate Invoice" action creates PDF and files under customer account
- Automatic status update to "Completed"

### Customer Records
- Searchable database view
- Individual customer pages showing: Service history, Invoices, Panel information, Contact details, Notes
- Quick action: "Schedule Next Cleaning"

## Component Library

### Buttons
- Primary: Filled with white text, rounded-lg, px-8 py-3
- Secondary: Outline style, same sizing
- Ghost: Text-only for tertiary actions
- All buttons: Smooth transitions, clear hover states

### Cards
- Subtle border or shadow (not both)
- Rounded corners (rounded-xl)
- Padding: p-6 to p-8
- Hover: Subtle lift effect (transform + shadow)

### Form Inputs
- Consistent height (h-12)
- Border style with focus ring
- Labels above inputs
- Inline validation messaging
- Rounded corners (rounded-lg)

### Tables (Admin)
- Striped rows for readability
- Sticky headers on scroll
- Row hover states
- Action buttons right-aligned

### Badges/Status Indicators
- Rounded-full pills
- Color-coded: Unverified (gray), Verified (green), In Progress (blue), Completed (emerald)

### Navigation
- Clean, horizontal navigation bar (public site)
- Vertical sidebar (admin dashboard)
- Active state indication
- Mobile: Hamburger menu

## Images

### Required Images
1. **Hero Image**: Large, high-quality photo of pristine solar panels on residential roof with clear blue sky, shot from slight aerial angle showing multiple panels gleaming in sunlight
2. **Before/After Comparison**: Side-by-side photos showing same solar panel array - one with visible dirt/debris/bird droppings, other after professional cleaning showing crystal clarity
3. **Service Process**: 4-5 photos showing technician at work - inspecting panels, gentle scrubbing, squeegee work, taking documentation photos
4. **Customer Testimonials Background**: Grid of completed residential projects, various roof types and panel configurations
5. **Environmental Impact**: Solar farm or large residential array against sunrise/sunset for emotional connection
6. **Admin Dashboard**: No images needed - icon-based interface

All images should be bright, optimistic, and professional. Avoid stock photo appearance - authentic service documentation preferred.

### Image Placement
- Hero: Full-width background with gradient overlay for text legibility
- Benefits Section: Small icons (not photos) for each benefit
- Proof Section: Before/After takes center stage
- Process: Inline with timeline steps
- Social Proof: Small customer photos in testimonial cards

## Accessibility
- Minimum contrast ratio: 4.5:1 for text
- Focus indicators on all interactive elements
- Semantic HTML structure throughout
- Form labels properly associated
- Admin dashboard: Keyboard navigation for all actions
- Alt text for all imagery

**Budget Confidence**: This comprehensive design balances marketing effectiveness with operational efficiency. The public site builds trust and converts leads, while the admin dashboard streamlines workflow. Every section serves a clear purpose in the customer journey or business operations.