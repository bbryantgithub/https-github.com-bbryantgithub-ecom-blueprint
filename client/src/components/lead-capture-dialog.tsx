import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLeadSchema, type InsertLead } from "@shared/schema";
import { useMutation } from "@tanstack/react-query";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface LeadCaptureDialogProps {
  children: React.ReactNode;
  simulationSnapshot?: {
    pillars: Array<{ name: string; score: number; category: string }>;
    marginalGain: number;
    effectiveGrowthPercentage: number;
    moneyLeftOnTable: number;
    optimizedRevenue: number;
  };
  currentRevenue?: number;
}

export function LeadCaptureDialog({ children, simulationSnapshot, currentRevenue }: LeadCaptureDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm<InsertLead>({
    resolver: zodResolver(insertLeadSchema),
    defaultValues: {
      name: "",
      email: "",
      company: "",
      phone: "",
      websiteUrl: "",
      currentRevenue: currentRevenue,
      simulationSnapshot: simulationSnapshot || undefined
    }
  });

  const submitLeadMutation = useMutation({
    mutationFn: async (data: InsertLead) => {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          currentRevenue: currentRevenue,
          simulationSnapshot: simulationSnapshot
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to submit");
      }

      return response.json();
    },
    onSuccess: () => {
      setIsSuccess(true);
      reset();
      setTimeout(() => {
        setOpen(false);
        setTimeout(() => setIsSuccess(false), 500);
      }, 3000);
    }
  });

  const onSubmit = (data: InsertLead) => {
    submitLeadMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] bg-card border-primary/20">
        <AnimatePresence mode="wait">
          {isSuccess ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="py-12 flex flex-col items-center justify-center text-center"
            >
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                <CheckCircle className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-2xl font-display font-bold mb-3">Request Submitted!</h3>
              <p className="text-muted-foreground max-w-sm">
                We've received your audit request. Our team will analyze your growth potential and reach out within 24 hours.
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <DialogHeader>
                <DialogTitle className="text-2xl font-display">Get Your Free Blueprint Audit</DialogTitle>
                <DialogDescription>
                  {simulationSnapshot ? (
                    <>
                      Based on your simulation, we've identified{" "}
                      <span className="text-primary font-semibold">
                        ${(simulationSnapshot.moneyLeftOnTable / 1000000).toFixed(2)}M
                      </span>{" "}
                      in untapped revenue. Let's unlock it together.
                    </>
                  ) : (
                    "Share your details and we'll create a custom optimization roadmap for your business."
                  )}
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-6">
                <div className="space-y-2">
                  <Label htmlFor="name" data-testid="label-name">Name *</Label>
                  <Input
                    id="name"
                    data-testid="input-name"
                    {...register("name")}
                    placeholder="John Smith"
                    className="bg-background/50 border-border"
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" data-testid="label-email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    data-testid="input-email"
                    {...register("email")}
                    placeholder="john@company.com"
                    className="bg-background/50 border-border"
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="company" data-testid="label-company">Company</Label>
                  <Input
                    id="company"
                    data-testid="input-company"
                    {...register("company")}
                    placeholder="Acme Inc."
                    className="bg-background/50 border-border"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="websiteUrl" data-testid="label-website">Website URL *</Label>
                  <Input
                    id="websiteUrl"
                    data-testid="input-website-url"
                    {...register("websiteUrl")}
                    placeholder="https://www.yourstore.com"
                    className="bg-background/50 border-border"
                  />
                  {errors.websiteUrl && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.websiteUrl.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" data-testid="label-phone">Phone</Label>
                  <Input
                    id="phone"
                    data-testid="input-phone"
                    {...register("phone")}
                    placeholder="+1 (555) 123-4567"
                    className="bg-background/50 border-border"
                  />
                </div>

                {submitLeadMutation.isError && (
                  <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-destructive">Submission Failed</p>
                      <p className="text-xs text-destructive/80 mt-1">
                        {submitLeadMutation.error?.message || "Please try again later"}
                      </p>
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full bg-primary hover:bg-primary/90 text-background font-semibold text-base h-12"
                  disabled={submitLeadMutation.isPending}
                  data-testid="button-submit-lead"
                >
                  {submitLeadMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Get My Free Audit"
                  )}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  We respect your privacy. Your information will never be shared.
                </p>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
