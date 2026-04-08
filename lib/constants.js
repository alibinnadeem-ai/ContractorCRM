export const TRADES   = ["General/Framing","Electrical","Plumbing/Mechanical","Landscaping","Roofing"];
export const REGIONS  = ["Sacramento","SF Bay Area","Los Angeles","San Diego","Fresno","Other"];
export const STATUSES = ["New","Contacted","Interested","Proposal Sent","Won","Lost"];
export const SOURCES  = ["Google Maps","CSLB","Yelp","Disaster Lead","Referral","Cold Outreach","LinkedIn","Other"];

export const TRADE_ICONS = {
  "General/Framing":"🏗️", Electrical:"⚡",
  "Plumbing/Mechanical":"🔧", Landscaping:"🌿", Roofing:"🏠",
};

export const STATUS_META = {
  New:            { bg:"#0f1e0f", br:"#2d5a27", tx:"#7ecb6b" },
  Contacted:      { bg:"#0f1a22", br:"#275a70", tx:"#6bbdcb" },
  Interested:     { bg:"#1e1e0a", br:"#6b6b20", tx:"#cbc86b" },
  "Proposal Sent":{ bg:"#1e120a", br:"#8a5a20", tx:"#cba06b" },
  Won:            { bg:"#0a1e10", br:"#20703a", tx:"#6bcb8a" },
  Lost:           { bg:"#1e0a0a", br:"#703020", tx:"#cb6b6b" },
};

export const TEMPLATES = [
  { id:1, trade:"General/Framing", title:"Subcontract Labor — GC Intro",
    subject:"Reliable Labor Crew Available — [REGION]",
    body:`Hi [Name],\n\nMy name is [Your Name]. I run a skilled Hispanic labor crew operating across [REGION]. We specialize in general labor and framing and want to partner with GCs who need dependable, experienced manpower.\n\n✔ Experienced crew — framing, demo, site prep, cleanup\n✔ Bilingual supervisor on every job\n✔ Competitive rates, flexible scheduling\n✔ We show up, every time\n\nWould love a 10-minute call about upcoming projects.\n\n[Your Name] | [Phone] | [Email]` },
  { id:2, trade:"Electrical", title:"Electrical Labor Subcontract",
    subject:"Electrical Labor Crew — Looking to Partner in CA",
    body:`Hi [Name],\n\nWe have a skilled electrical labor crew available for subcontract work in [REGION].\n\n• Rough-in and finish electrical\n• Panel work and conduit runs\n• Residential & commercial\n\nFlexible on scheduling and pricing. Quick call this week?\n\n[Your Name] | [Phone] | [Email]` },
  { id:3, trade:"Landscaping", title:"Landscaping Direct Bid",
    subject:"Landscaping & Ground Maintenance — Free Estimate",
    body:`Hi [Name],\n\nWe're a local crew offering professional landscaping in [REGION] — maintenance, cleanup, irrigation, grading, and hardscape.\n\n✅ HOAs & property managers\n✅ GCs — site prep & finish grading\n✅ Commercial owners\n\nFree estimate, fast turnaround.\n\n[Your Name] | [Phone]` },
  { id:4, trade:"Roofing", title:"Roofing Labor Subcontract",
    subject:"Roofing Labor Crew — Available Now in CA",
    body:`Hi [Name],\n\nExperienced roofing labor crew available for subcontract in [REGION].\n\n• Tear-off and disposal\n• Shingle, tile, flat roof install\n• Underlayment and flashing\n• Emergency patching\n\nSafety-trained. Residential and light commercial.\n\n[Your Name] | [Phone]` },
  { id:5, trade:"Plumbing/Mechanical", title:"Plumbing Labor Subcontract",
    subject:"Plumbing Labor Crew — Subcontract Available",
    body:`Hi [Name],\n\nSkilled plumbing & mechanical labor crew available in [REGION].\n\n• Rough-in plumbing\n• Pipe laying, trenching, backfill\n• Fixture installation\n• HVAC support\n\n[Your Name] | [Phone] | [Email]` },
  { id:6, trade:"General/Framing", title:"Disaster Recovery — Emergency Outreach",
    subject:"Labor Crew Available for Emergency Rebuild — [AREA]",
    body:`Hi [Name],\n\nWith the recent [DISASTER TYPE] affecting [AREA], we know contractors are overwhelmed. My experienced labor crew is available NOW for emergency and rebuild work.\n\n✔ Available 6 days/week\n✔ Fast mobilization — start within 48 hours\n✔ Experienced in post-disaster site work\n✔ Bilingual crew, bilingual supervisor\n\nLet's talk — this week.\n\n[Your Name] | [Phone] | [Email]` },
];

export const blankLead = () => ({
  company:"", contact:"", phone:"", email:"",
  address:"", website:"", rating:"",
  trade:"General/Framing", region:"Sacramento",
  status:"New", source:"Other",
  notes:"", last_contact:"", disaster_tag:"",
});
