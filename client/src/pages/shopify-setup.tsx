import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ShoppingBag, 
  Settings, 
  Key, 
  Copy, 
  CheckCircle, 
  ExternalLink,
  ChevronRight,
  Shield,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";

const REQUIRED_SCOPES = [
  { scope: "read_products", description: "View products and inventory" },
  { scope: "read_orders", description: "View order history and data" },
  { scope: "read_customers", description: "View customer information" },
  { scope: "read_inventory", description: "View stock levels" },
  { scope: "read_locations", description: "View warehouse locations" },
  { scope: "read_themes", description: "View theme information" },
  { scope: "read_content", description: "View pages and content" },
];

export default function ShopifySetupPage() {
  const [copiedScope, setCopiedScope] = useState<string | null>(null);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedScope(label);
    setTimeout(() => setCopiedScope(null), 2000);
  };

  const allScopes = REQUIRED_SCOPES.map(s => s.scope).join(", ");

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 to-gray-900">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/20 mb-6">
            <ShoppingBag className="w-8 h-8 text-emerald-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-4">
            Connect Your Shopify Store
          </h1>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto">
            Follow these steps to create a custom app in your Shopify admin and provide us with the access token needed for your store audit.
          </p>
        </div>

        <div className="space-y-6">
          {/* Step 1 */}
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-white">
                <Badge className="bg-emerald-500 text-white px-3 py-1">Step 1</Badge>
                Open Your Shopify Admin
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-300">
                Log into your Shopify admin panel and navigate to:
              </p>
              <div className="bg-gray-800 rounded-lg p-4 flex items-center gap-2 text-gray-300">
                <Settings className="w-5 h-5 text-gray-500" />
                <span>Settings</span>
                <ChevronRight className="w-4 h-4 text-gray-600" />
                <span>Apps and sales channels</span>
                <ChevronRight className="w-4 h-4 text-gray-600" />
                <span className="text-emerald-400 font-medium">Develop apps</span>
              </div>
              <p className="text-sm text-gray-500">
                If you don't see "Develop apps", click "Allow custom app development" first.
              </p>
            </CardContent>
          </Card>

          {/* Step 2 */}
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-white">
                <Badge className="bg-emerald-500 text-white px-3 py-1">Step 2</Badge>
                Create a New App
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="list-decimal list-inside space-y-3 text-gray-300">
                <li>Click <span className="font-medium text-white">"Create an app"</span></li>
                <li>Enter app name: <span className="font-mono bg-gray-800 px-2 py-1 rounded text-emerald-400">eComBlueprint Audit</span></li>
                <li>Click <span className="font-medium text-white">"Create app"</span></li>
              </ol>
            </CardContent>
          </Card>

          {/* Step 3 */}
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-white">
                <Badge className="bg-emerald-500 text-white px-3 py-1">Step 3</Badge>
                Configure API Scopes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-300">
                Click <span className="font-medium text-white">"Configure Admin API scopes"</span> and select these permissions:
              </p>
              <div className="bg-gray-800 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-gray-400">Required Scopes</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(allScopes, "all")}
                    className="text-emerald-400 hover:text-emerald-300"
                  >
                    {copiedScope === "all" ? (
                      <>
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-1" />
                        Copy all
                      </>
                    )}
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {REQUIRED_SCOPES.map((item) => (
                    <div
                      key={item.scope}
                      className="flex items-center gap-2 bg-gray-900 rounded px-3 py-2"
                    >
                      <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                      <div>
                        <code className="text-emerald-400 text-sm">{item.scope}</code>
                        <p className="text-xs text-gray-500">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-sm text-gray-500">
                After selecting, click <span className="font-medium text-white">"Save"</span> at the top of the page.
              </p>
            </CardContent>
          </Card>

          {/* Step 4 */}
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-white">
                <Badge className="bg-emerald-500 text-white px-3 py-1">Step 4</Badge>
                Install the App
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="list-decimal list-inside space-y-3 text-gray-300">
                <li>Go to the <span className="font-medium text-white">"API credentials"</span> tab</li>
                <li>Click <span className="font-medium text-white">"Install app"</span></li>
                <li>Confirm by clicking <span className="font-medium text-white">"Install"</span> in the dialog</li>
              </ol>
            </CardContent>
          </Card>

          {/* Step 5 */}
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-white">
                <Badge className="bg-emerald-500 text-white px-3 py-1">Step 5</Badge>
                Copy the Access Token
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                <p className="text-amber-400 flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>
                    <span className="font-medium">Important:</span> The Admin API access token is only shown once! 
                    Copy it immediately after installation.
                  </span>
                </p>
              </div>
              <ol className="list-decimal list-inside space-y-3 text-gray-300">
                <li>After installation, you'll see the <span className="font-medium text-white">"Admin API access token"</span></li>
                <li>Click <span className="font-medium text-white">"Reveal token once"</span></li>
                <li>Copy the token (starts with <code className="text-emerald-400">shpat_</code>)</li>
              </ol>
            </CardContent>
          </Card>

          {/* Step 6 */}
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-white">
                <Badge className="bg-emerald-500 text-white px-3 py-1">Step 6</Badge>
                Send Us the Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-300">
                Send the following information to your eComBlueprint contact:
              </p>
              <div className="bg-gray-800 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Key className="w-5 h-5 text-emerald-500" />
                  <div>
                    <p className="text-white font-medium">Admin API Access Token</p>
                    <p className="text-sm text-gray-500">The token you copied (shpat_...)</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <ShoppingBag className="w-5 h-5 text-emerald-500" />
                  <div>
                    <p className="text-white font-medium">Store Domain</p>
                    <p className="text-sm text-gray-500">e.g., your-store.myshopify.com</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Note */}
          <Card className="bg-emerald-500/10 border-emerald-500/30">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <Shield className="w-8 h-8 text-emerald-400 flex-shrink-0" />
                <div>
                  <h3 className="text-lg font-semibold text-emerald-400 mb-2">Your Data is Secure</h3>
                  <p className="text-gray-300">
                    We only request <span className="font-medium">read-only</span> permissions. 
                    We cannot modify your products, orders, or any store data. 
                    Your access token is encrypted and stored securely.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Help */}
          <div className="text-center pt-8">
            <p className="text-gray-400 mb-4">
              Need help? Contact your eComBlueprint representative or email us.
            </p>
            <Button variant="outline" asChild>
              <a href="mailto:support@ecomplete.co.za">
                <ExternalLink className="w-4 h-4 mr-2" />
                Contact Support
              </a>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
