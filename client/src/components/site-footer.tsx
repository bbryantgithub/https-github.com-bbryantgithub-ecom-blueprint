import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LeadCaptureDialog } from "@/components/lead-capture-dialog";

export function SiteFooter() {
  return (
    <footer className="bg-card border-t border-white/10 py-12 px-4 mt-20">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary" />
              <span className="text-xl font-display font-bold text-white">
                eCom Blueprint
              </span>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed">
              We help e-commerce businesses identify friction points, optimize marginal gains, and achieve their true revenue potential through data-driven audits and execution.
            </p>
            <LeadCaptureDialog>
              <Button className="bg-primary text-background hover:bg-primary/90 font-semibold" data-testid="button-audit-footer">
                Get Your Free Audit
              </Button>
            </LeadCaptureDialog>
          </div>
          
          <div>
            <h4 className="font-bold text-white mb-4">Services</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <LeadCaptureDialog>
                <li className="hover:text-primary cursor-pointer">Full Business Audit</li>
              </LeadCaptureDialog>
              <li className="hover:text-primary cursor-pointer">Roadmap Development</li>
              <li className="hover:text-primary cursor-pointer">Tech Stack Optimization</li>
              <li className="hover:text-primary cursor-pointer">Performance Marketing</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white mb-4">Company</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="hover:text-primary cursor-pointer">About Us</li>
              <li className="hover:text-primary cursor-pointer">Case Studies</li>
              <LeadCaptureDialog>
                <li className="hover:text-primary cursor-pointer">Contact</li>
              </LeadCaptureDialog>
              <li className="hover:text-primary cursor-pointer">Privacy Policy</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white mb-4">Connect</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="hover:text-primary cursor-pointer">LinkedIn</li>
              <li className="hover:text-primary cursor-pointer">Twitter</li>
              <li className="hover:text-primary cursor-pointer">Instagram</li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
          <p>&copy; 2025 eCom Blueprint. All rights reserved.</p>
          <div className="flex items-center gap-2">
            <span>Powered by</span>
            <span className="font-bold text-white">eComplete</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
