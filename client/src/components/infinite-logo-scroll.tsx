import { cn } from "@/lib/utils";

export function InfiniteLogoScroll() {
  const platforms = [
    { name: "Shopify Plus", color: "text-[#95BF47]" },
    { name: "Magento", color: "text-[#F26322]" },
    { name: "BigCommerce", color: "text-[#121212]" },
    { name: "WooCommerce", color: "text-[#96588a]" },
    { name: "Salesforce", color: "text-[#00A1E0]" },
  ];

  const clients = [
    "Adidas", "Samsung", "Reebok", "JEEP", "New Balance", "Superdry", "Levis"
  ];

  return (
    <div className="w-full mt-20 pt-16 border-t border-white/5">
      <div className="container mx-auto px-4">
        {/* Platforms Section */}
        <div className="mb-12">
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-[0.15em] text-center mb-6">
            Platform Expertise
          </p>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-4">
            {platforms.map((platform, i) => (
              <div 
                key={i} 
                className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
              >
                <div className={cn("w-2 h-2 rounded-full bg-current", platform.color)}></div>
                <span className="text-sm font-medium">{platform.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-4 mb-12">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-[0.15em]">Trusted By</span>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
        </div>

        {/* Clients Section */}
        <div className="flex flex-wrap justify-center gap-x-12 gap-y-4">
          {clients.map((client, i) => (
            <span 
              key={i} 
              className="text-lg font-display font-bold text-white/30 hover:text-white/60 transition-colors uppercase tracking-widest"
            >
              {client}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
