import { Button } from "@/components/ui/button";
import { Activity } from "lucide-react";
import { LeadCaptureDialog } from "@/components/lead-capture-dialog";
import { Link } from "wouter";

export function SiteHeader() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-6 h-6 text-primary" />
          <span className="text-xl font-display font-bold tracking-tight text-white">
            eCom Blueprint
          </span>
        </div>
        
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
          <a href="#methodology" className="hover:text-primary transition-colors">Methodology</a>
          <a href="#simulator" className="hover:text-primary transition-colors">Simulator</a>
          <a href="#process" className="hover:text-primary transition-colors">Process</a>
          <a href="#results" className="hover:text-primary transition-colors">Case Studies</a>
        </nav>

        <div className="flex items-center gap-4">
          <Link href="/login">
            <Button variant="ghost" className="hidden sm:flex hover:text-primary" data-testid="button-login">Log In</Button>
          </Link>
          <LeadCaptureDialog>
            <Button className="bg-primary text-background hover:bg-primary/90 font-semibold" data-testid="button-audit-header">
              Get Your Audit
            </Button>
          </LeadCaptureDialog>
        </div>
      </div>
    </header>
  );
}
