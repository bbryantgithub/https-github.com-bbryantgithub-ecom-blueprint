import { cn } from "@/lib/utils";

export function InfiniteLogoScroll() {
  const platforms = [
    { name: "Shopify Plus", color: "bg-[#95BF47]" },
    { name: "Magento", color: "bg-[#F26322]" },
    { name: "Salesforce", color: "bg-[#00A1E0]" },
    { name: "BigCommerce", color: "bg-[#121212] border border-white/20" },
    { name: "WooCommerce", color: "bg-[#96588a]" },
  ];

  const brands = [
    "Reebok", "JEEP", "eComplete", "Smollan", "Samsung", "Adidas"
  ];

  return (
    <div className="w-full mt-24 border-y border-white/5 bg-black/20 backdrop-blur-sm overflow-hidden py-12">
      <div className="container mx-auto px-4 mb-8 text-center">
        <p className="text-xs font-mono text-muted-foreground uppercase tracking-[0.2em]">
          Optimizing The World's Best Ecosystems
        </p>
      </div>

      <div className="flex flex-col gap-8 relative">
        {/* Gradient Masks */}
        <div className="absolute left-0 top-0 bottom-0 w-20 md:w-40 bg-gradient-to-r from-background to-transparent z-10"></div>
        <div className="absolute right-0 top-0 bottom-0 w-20 md:w-40 bg-gradient-to-l from-background to-transparent z-10"></div>

        {/* Row 1: Platforms (Left) */}
        <div className="flex gap-16 animate-infinite-scroll hover:[animation-play-state:paused] w-max">
          {[...platforms, ...platforms, ...platforms].map((platform, i) => (
            <div key={i} className="flex items-center gap-3 opacity-50 hover:opacity-100 transition-opacity cursor-default group">
              <div className={cn("w-2 h-2 rounded-full", platform.color, "group-hover:scale-125 transition-transform duration-300 shadow-[0_0_10px_currentColor]")}></div>
              <span className="text-xl font-display font-bold text-white/80 group-hover:text-white">{platform.name}</span>
            </div>
          ))}
        </div>

        {/* Row 2: Brands (Right - slower) */}
        <div className="flex gap-24 animate-infinite-scroll-reverse hover:[animation-play-state:paused] w-max ml-[-100px]">
           {[...brands, ...brands, ...brands].map((brand, i) => (
            <span key={i} className="text-xl font-display font-bold text-white/40 hover:text-white transition-colors cursor-default uppercase tracking-widest">
              {brand}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
