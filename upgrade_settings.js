const fs = require('fs');
const path = require('path');

const files = [
  {
    name: 'organization.tsx',
    headerMatch: /<div class="max-w-4xl mx-auto p-6">\s*<h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">\s*Organization Profile\s*<\/h1>\s*<p class="text-muted-foreground mb-6">\s*Manage your organization's professional details and contact\s*information\.\s*<\/p>/,
    headerReplace: `<div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  Organization Settings
                </div>
                <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">
                  Organization Profile
                </h1>
                <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                  Manage your organization's professional details and contact information.
                </p>
              </div>
            </div>
          </header>`
  },
  {
    name: 'team.tsx',
    headerMatch: /<div class="p-8 max-w-6xl mx-auto space-y-12 animate-fade-in">\s*<header>\s*<h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">\s*Team & Access\s*<\/h1>\s*<p class="text-muted-foreground font-mono mt-2">\s*Manage personnel for \{tenantName\}\s*<\/p>\s*<\/header>/,
    headerReplace: `<div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  Access Management
                </div>
                <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">
                  Team & Access
                </h1>
                <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                  Manage personnel for {tenantName}
                </p>
              </div>
            </div>
          </header>`
  },
  {
    name: 'notifications.tsx',
    headerMatch: /<div class="max-w-6xl mx-auto p-8 space-y-12 animate-fade-in">\s*<header>\s*<h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">\s*Notifications\.\s*<\/h1>\s*<p class="text-muted-foreground font-mono mt-2 max-w-2xl">\s*Control how and when you receive alerts\.\s*<\/p>\s*<\/header>/,
    headerReplace: `<div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  Communication
                </div>
                <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">
                  Notifications
                </h1>
                <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                  Control how and when you receive alerts.
                </p>
              </div>
            </div>
          </header>`
  },
  {
    name: 'compliance.tsx',
    headerMatch: /<div class="max-w-4xl mx-auto p-6 space-y-12">\s*<header class="border-b-4 border-foreground pb-8">\s*<h1 class="text-6xl md:text-7xl font-serif font-black tracking-tighter uppercase leading-none">\s*Compliance\.\s*<\/h1>\s*<p class="text-xl md:text-2xl font-bold text-muted-foreground mt-6 uppercase tracking-widest max-w-2xl">\s*Verification, anchoring, and legal defaults\.\s*<\/p>\s*<\/header>/,
    headerReplace: `<div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  Legal & Security
                </div>
                <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">
                  Compliance
                </h1>
                <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                  Verification, anchoring, and legal defaults.
                </p>
              </div>
            </div>
          </header>`
  },
  {
    name: 'integrations.tsx',
    headerMatch: /<div class="max-w-6xl mx-auto p-8 space-y-12 animate-fade-in">\s*<header>\s*<h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">\s*Integrations\.\s*<\/h1>\s*<p class="text-muted-foreground font-mono mt-2 max-w-2xl">\s*Providers, APIs, and AI configuration\.\s*<\/p>\s*<\/header>/,
    headerReplace: `<div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  Connected Apps
                </div>
                <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">
                  Integrations
                </h1>
                <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                  Providers, APIs, and AI configuration.
                </p>
              </div>
            </div>
          </header>`
  }
];

const dir = '/home/kagz03/VS Code/MOU-Guru/backend/routes/settings';

for (const f of files) {
  const p = path.join(dir, f.name);
  let c = fs.readFileSync(p, 'utf8');
  if (f.headerMatch.test(c)) {
    c = c.replace(f.headerMatch, f.headerReplace);
    // Replace the end tag
    c = c.replace(/<\/div>\s*<\/AppLayout>/, '  </div>\n      </div>\n    </AppLayout>');
    fs.writeFileSync(p, c);
    console.log(`Updated ${f.name}`);
  } else {
    console.log(`Match failed for ${f.name}`);
  }
}
