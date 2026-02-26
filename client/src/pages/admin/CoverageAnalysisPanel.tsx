import React, { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertCircle, CheckCircle, ChevronDown, ChevronRight, Circle, Database, Eye,
  Pencil, ShoppingBag, TrendingUp, XCircle, Zap, Loader2
} from "lucide-react";

function CoverageAnalysisPanel() {
  const [search, setSearch] = useState("");
  const [sectorFilter, setSectorFilter] = useState("all");
  const [showShopify, setShowShopify] = useState(false);
  const [showGA4, setShowGA4] = useState(false);
  const [showNotScoreable, setShowNotScoreable] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [showSectorSummary, setShowSectorSummary] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/admin/coverage-analysis"],
    queryFn: async () => {
      const res = await fetch("/api/admin/coverage-analysis", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch coverage analysis");
      return res.json();
    },
  });

  const analysis = data?.data;

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const sectors = analysis?.features
    ? [...new Set(analysis.features.map((f: any) => f.sectorName))].sort()
    : [];

  const filteredFeatures = analysis?.features?.filter((f: any) => {
    if (search) {
      const q = search.toLowerCase();
      if (!f.featureId.toLowerCase().includes(q) && !f.featureName.toLowerCase().includes(q)) return false;
    }
    if (sectorFilter !== "all" && f.sectorName !== sectorFilter) return false;
    if (showShopify && !f.shopify?.canAutoScore) return false;
    if (showGA4 && !f.ga4?.canAutoScore) return false;
    if (showNotScoreable && (f.shopify?.canAutoScore || f.ga4?.canAutoScore)) return false;
    if (statusFilter === "scored" && !f.shopify?.currentlyScored && !f.ga4?.currentlyScored) return false;
    if (statusFilter === "could_add" && !(
      (f.shopify?.canAutoScore && !f.shopify?.currentlyScored) ||
      (f.ga4?.canAutoScore && !f.ga4?.currentlyScored)
    )) return false;
    if (statusFilter === "cannot" && (f.shopify?.canAutoScore || f.ga4?.canAutoScore)) return false;
    return true;
  }) || [];

  const sectorBreakdown = sectors.map((sector: string) => {
    const sectorFeatures = analysis?.features?.filter((f: any) => f.sectorName === sector) || [];
    return {
      sector,
      total: sectorFeatures.length,
      shopifyScored: sectorFeatures.filter((f: any) => f.shopify?.currentlyScored).length,
      shopifyCan: sectorFeatures.filter((f: any) => f.shopify?.canAutoScore).length,
      ga4Scored: sectorFeatures.filter((f: any) => f.ga4?.currentlyScored).length,
      ga4Can: sectorFeatures.filter((f: any) => f.ga4?.canAutoScore).length,
    };
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading coverage analysis...</span>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <AlertCircle className="w-8 h-8 mx-auto mb-3 text-rose-400" />
        <p>Failed to load coverage analysis</p>
      </div>
    );
  }

  const shopifyPct = analysis.totalFeatures > 0 ? Math.round((analysis.shopify.currentlyScored / analysis.totalFeatures) * 100) : 0;
  const ga4Pct = analysis.totalFeatures > 0 ? Math.round((analysis.ga4.currentlyScored / analysis.totalFeatures) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-white/10">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20">
                <BarChart3 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Features</p>
                <p className="text-2xl font-bold" data-testid="text-total-features">{analysis.totalFeatures}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/10">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/20">
                <ShoppingBag className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Shopify Auto-Score</p>
                <p className="text-lg font-bold" data-testid="text-shopify-stats">
                  {analysis.shopify.canAutoScore} can / {analysis.shopify.currentlyScored} scored
                </p>
                <div className="w-full bg-white/10 rounded-full h-1.5 mt-1">
                  <div className="bg-emerald-400 h-1.5 rounded-full" style={{ width: `${shopifyPct}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{shopifyPct}% coverage</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/10">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <TrendingUp className="w-5 h-5 text-blue-400" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">GA4 Auto-Score</p>
                <p className="text-lg font-bold" data-testid="text-ga4-stats">
                  {analysis.ga4.canAutoScore} can / {analysis.ga4.currentlyScored} scored
                </p>
                <div className="w-full bg-white/10 rounded-full h-1.5 mt-1">
                  <div className="bg-blue-400 h-1.5 rounded-full" style={{ width: `${ga4Pct}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{ga4Pct}% coverage</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/10">
          <CardContent className="pt-4">
            <div className="flex flex-col gap-1.5">
              <p className="text-xs text-muted-foreground mb-1">New Integrations (Implemented)</p>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-amber-400" /> Lighthouse</span>
                <Badge className="bg-amber-500/20 text-amber-400" data-testid="text-lighthouse">{analysis.lighthouse?.totalFeatures ?? 27} features</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5"><Database className="w-3.5 h-3.5 text-blue-400" /> BuiltWith</span>
                <Badge className="bg-blue-500/20 text-blue-400" data-testid="text-builtwith">{analysis.builtWith?.totalFeatures ?? 18} features</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5"><Eye className="w-3.5 h-3.5 text-emerald-400" /> Frontend Crawler</span>
                <Badge className="bg-emerald-500/20 text-emerald-400" data-testid="text-crawler">{analysis.frontendCrawler?.totalFeatures ?? 50} features</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5"><Pencil className="w-3.5 h-3.5 text-orange-400" /> Manual Only</span>
                <Badge className="bg-orange-500/20 text-orange-400" data-testid="text-manual-only">{analysis.manualOnly}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-white/10">
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              placeholder="Search by ID or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
              data-testid="input-coverage-search"
            />
            <Select value={sectorFilter} onValueChange={setSectorFilter}>
              <SelectTrigger className="w-48" data-testid="select-sector-filter">
                <SelectValue placeholder="All Sectors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sectors</SelectItem>
                {sectors.map((s: string) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44" data-testid="select-status-filter">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="scored">Currently Scored</SelectItem>
                <SelectItem value="could_add">Could Add</SelectItem>
                <SelectItem value="cannot">Cannot Score</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-4 ml-auto">
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <Checkbox checked={showShopify} onCheckedChange={(v) => setShowShopify(!!v)} data-testid="toggle-shopify" />
                Shopify
              </label>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <Checkbox checked={showGA4} onCheckedChange={(v) => setShowGA4(!!v)} data-testid="toggle-ga4" />
                GA4
              </label>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <Checkbox checked={showNotScoreable} onCheckedChange={(v) => setShowNotScoreable(!!v)} data-testid="toggle-not-scoreable" />
                Not Scoreable
              </label>
            </div>
          </div>
          <div className="text-xs text-muted-foreground mt-2">
            Showing {filteredFeatures.length} of {analysis.totalFeatures} features
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/10">
        <ScrollArea className="h-[600px]">
          <Table>
            <TableHeader>
              <TableRow className="border-white/10">
                <TableHead className="w-8"></TableHead>
                <TableHead className="w-24">ID</TableHead>
                <TableHead>Feature</TableHead>
                <TableHead className="w-32">Sector</TableHead>
                <TableHead className="w-20 text-center">Shopify</TableHead>
                <TableHead className="w-20 text-center">GA4</TableHead>
                <TableHead className="w-28">Alt Method</TableHead>
                <TableHead className="w-24 text-center">Confidence</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredFeatures.map((f: any) => {
                const isExpanded = expandedRows.has(f.featureId);
                const shopifyConf = f.shopify?.confidence || "low";
                const ga4Conf = f.ga4?.confidence || "low";
                const maxConf = shopifyConf === "high" || ga4Conf === "high" ? "high" : shopifyConf === "medium" || ga4Conf === "medium" ? "medium" : "low";

                return (
                  <React.Fragment key={f.featureId}>
                    <TableRow
                      className="border-white/5 cursor-pointer hover:bg-white/5"
                      onClick={() => toggleRow(f.featureId)}
                      data-testid={`row-feature-${f.featureId}`}
                    >
                      <TableCell className="p-2">
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">{f.featureId}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{f.featureName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{f.sectorName}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {f.shopify?.currentlyScored ? (
                          <CheckCircle className="w-4 h-4 text-emerald-400 mx-auto" />
                        ) : f.shopify?.canAutoScore ? (
                          <Circle className="w-4 h-4 text-amber-400 mx-auto" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 mx-auto" />
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {f.ga4?.currentlyScored ? (
                          <CheckCircle className="w-4 h-4 text-emerald-400 mx-auto" />
                        ) : f.ga4?.canAutoScore ? (
                          <Circle className="w-4 h-4 text-amber-400 mx-auto" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 mx-auto" />
                        )}
                      </TableCell>
                      <TableCell>
                        {f.alternativeMethod && (
                          <Badge className={
                            f.alternativeMethod.toLowerCase().includes("code scanner") || f.alternativeMethod.toLowerCase().includes("code_scanner") ? "bg-cyan-500/20 text-cyan-400" :
                            f.alternativeMethod.toLowerCase().includes("pagespeed") ? "bg-violet-500/20 text-violet-400" :
                            f.alternativeMethod.toLowerCase().includes("frontend crawl") || f.alternativeMethod.toLowerCase().includes("frontend_crawl") ? "bg-sky-500/20 text-sky-400" :
                            "bg-orange-500/20 text-orange-400"
                          }>
                            {f.alternativeMethod}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={
                          maxConf === "high" ? "bg-emerald-500/20 text-emerald-400" :
                          maxConf === "medium" ? "bg-amber-500/20 text-amber-400" :
                          "bg-rose-500/20 text-rose-400"
                        }>
                          {maxConf}
                        </Badge>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow className="border-white/5 bg-white/[0.02]">
                        <TableCell colSpan={8} className="p-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <p className="text-xs font-medium text-emerald-400 flex items-center gap-1">
                                <ShoppingBag className="w-3.5 h-3.5" /> Shopify
                              </p>
                              <div className="bg-black/20 rounded p-3 space-y-1.5 text-xs">
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Can Auto-Score:</span>
                                  <span>{f.shopify?.canAutoScore ? "Yes" : "No"}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Currently Scored:</span>
                                  <span>{f.shopify?.currentlyScored ? "Yes" : "No"}</span>
                                </div>
                                {f.shopify?.dataSource && (
                                  <div>
                                    <span className="text-muted-foreground">Data Source:</span>
                                    <code className="ml-2 bg-white/10 px-1.5 py-0.5 rounded text-xs">{f.shopify.dataSource}</code>
                                  </div>
                                )}
                                {f.shopify?.reason && (
                                  <div>
                                    <span className="text-muted-foreground">Reason:</span>
                                    <p className="mt-0.5 text-white/70">{f.shopify.reason}</p>
                                  </div>
                                )}
                                {f.shopify?.confidence && (
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Confidence:</span>
                                    <Badge className={
                                      f.shopify.confidence === "high" ? "bg-emerald-500/20 text-emerald-400" :
                                      f.shopify.confidence === "medium" ? "bg-amber-500/20 text-amber-400" :
                                      "bg-rose-500/20 text-rose-400"
                                    }>{f.shopify.confidence}</Badge>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="space-y-2">
                              <p className="text-xs font-medium text-blue-400 flex items-center gap-1">
                                <TrendingUp className="w-3.5 h-3.5" /> GA4
                              </p>
                              <div className="bg-black/20 rounded p-3 space-y-1.5 text-xs">
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Can Auto-Score:</span>
                                  <span>{f.ga4?.canAutoScore ? "Yes" : "No"}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Currently Scored:</span>
                                  <span>{f.ga4?.currentlyScored ? "Yes" : "No"}</span>
                                </div>
                                {f.ga4?.dataSource && (
                                  <div>
                                    <span className="text-muted-foreground">Data Source:</span>
                                    <code className="ml-2 bg-white/10 px-1.5 py-0.5 rounded text-xs">{f.ga4.dataSource}</code>
                                  </div>
                                )}
                                {f.ga4?.reason && (
                                  <div>
                                    <span className="text-muted-foreground">Reason:</span>
                                    <p className="mt-0.5 text-white/70">{f.ga4.reason}</p>
                                  </div>
                                )}
                                {f.ga4?.confidence && (
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Confidence:</span>
                                    <Badge className={
                                      f.ga4.confidence === "high" ? "bg-emerald-500/20 text-emerald-400" :
                                      f.ga4.confidence === "medium" ? "bg-amber-500/20 text-amber-400" :
                                      "bg-rose-500/20 text-rose-400"
                                    }>{f.ga4.confidence}</Badge>
                                  </div>
                                )}
                              </div>
                            </div>
                            {!f.shopify?.canAutoScore && !f.ga4?.canAutoScore && f.alternativeMethod && (
                              <div className="col-span-2 mt-2 space-y-2">
                                <p className="text-xs font-medium text-amber-400 flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5" /> Alternative Detection Source
                                </p>
                                <div className="bg-black/20 rounded p-3 text-xs">
                                  <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground">Detection Method:</span>
                                    <Badge className={
                                      f.alternativeMethod.toLowerCase().includes("code scanner") || f.alternativeMethod.toLowerCase().includes("code_scanner") ? "bg-cyan-500/20 text-cyan-400" :
                                      f.alternativeMethod.toLowerCase().includes("pagespeed") ? "bg-violet-500/20 text-violet-400" :
                                      f.alternativeMethod.toLowerCase().includes("frontend crawl") || f.alternativeMethod.toLowerCase().includes("frontend_crawl") ? "bg-sky-500/20 text-sky-400" :
                                      "bg-orange-500/20 text-orange-400"
                                    }>{f.alternativeMethod}</Badge>
                                  </div>
                                  <p className="mt-2 text-white/70">This feature cannot be auto-scored via Shopify Admin API or GA4 Data API. It requires <span className="text-white font-medium">{f.alternativeMethod}</span> for detection and scoring.</p>
                                </div>
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>

      <Card className="border-white/10">
        <CardHeader
          className="cursor-pointer"
          onClick={() => setShowSectorSummary(!showSectorSummary)}
          data-testid="toggle-sector-summary"
        >
          <CardTitle className="text-sm flex items-center gap-2">
            {showSectorSummary ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            Sector Summary
          </CardTitle>
        </CardHeader>
        {showSectorSummary && (
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-white/10">
                  <TableHead>Sector</TableHead>
                  <TableHead className="text-center">Total</TableHead>
                  <TableHead className="text-center">Shopify Scored</TableHead>
                  <TableHead className="text-center">Shopify Can</TableHead>
                  <TableHead className="text-center">GA4 Scored</TableHead>
                  <TableHead className="text-center">GA4 Can</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sectorBreakdown.map((s: any) => (
                  <TableRow key={s.sector} className="border-white/5" data-testid={`row-sector-${s.sector}`}>
                    <TableCell><Badge variant="outline">{s.sector}</Badge></TableCell>
                    <TableCell className="text-center">{s.total}</TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-emerald-500/20 text-emerald-400">{s.shopifyScored}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-amber-500/20 text-amber-400">{s.shopifyCan}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-emerald-500/20 text-emerald-400">{s.ga4Scored}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-amber-500/20 text-amber-400">{s.ga4Can}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>
    </div>
  );
}


export { CoverageAnalysisPanel };
