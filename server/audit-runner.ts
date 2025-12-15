import { spawn } from "child_process";
import { storage } from "./storage";
import path from "path";
import fs from "fs";

interface AuditResult {
  target_url: string;
  overall_score: number;
  grade: string;
  platform: string;
  region: string;
  features_checked: number;
  features_passed: number;
  issues_critical: number;
  issues_warning: number;
  sector_scores: Record<string, number>;
  technologies: Record<string, string[]>;
  top_recommendations: Array<{
    title: string;
    description: string;
    sector: string;
    impact: string;
    expected_impact?: Record<string, string>;
    best_tools?: string[];
  }>;
  full_results: any;
  html_report_path?: string;
  json_report_path?: string;
}

export async function runAudit(
  auditId: number,
  targetUrl: string,
  mode: "quick" | "standard" | "deep" = "standard"
): Promise<void> {
  const auditToolPath = path.join(process.cwd(), "server", "audit-tool");
  const reportsDir = path.join(auditToolPath, "reports");

  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  await storage.updateAudit(auditId, {
    status: "running",
    startedAt: new Date(),
  });

  const pythonProcess = spawn("python3", [
    path.join(auditToolPath, "main.py"),
    targetUrl,
    "--mode", mode,
    "--output", "json",
    "--quiet"
  ], {
    cwd: auditToolPath,
    env: { ...process.env }
  });

  let stdout = "";
  let stderr = "";

  pythonProcess.stdout.on("data", (data) => {
    stdout += data.toString();
  });

  pythonProcess.stderr.on("data", (data) => {
    stderr += data.toString();
    console.error(`Audit ${auditId} stderr:`, data.toString());
  });

  pythonProcess.on("close", async (code) => {
    try {
      if (code !== 0) {
        await storage.updateAudit(auditId, {
          status: "failed",
          errorMessage: stderr || `Process exited with code ${code}`,
          finishedAt: new Date(),
        });
        return;
      }

      const result: AuditResult = JSON.parse(stdout);

      await storage.updateAudit(auditId, {
        status: "completed",
        overallScore: result.overall_score,
        grade: result.grade,
        platform: result.platform,
        region: result.region,
        featuresChecked: result.features_checked,
        featuresPassed: result.features_passed,
        issuesCritical: result.issues_critical,
        issuesWarning: result.issues_warning,
        sectorScores: result.sector_scores,
        technologies: result.technologies,
        topRecommendations: result.top_recommendations,
        fullResults: result.full_results,
        htmlReportPath: result.html_report_path,
        jsonReportPath: result.json_report_path,
        finishedAt: new Date(),
      });

      console.log(`Audit ${auditId} completed successfully with score ${result.overall_score}`);
    } catch (parseError) {
      console.error(`Failed to parse audit results for ${auditId}:`, parseError);
      await storage.updateAudit(auditId, {
        status: "failed",
        errorMessage: `Failed to parse results: ${parseError}`,
        finishedAt: new Date(),
      });
    }
  });

  pythonProcess.on("error", async (error) => {
    console.error(`Failed to start audit process for ${auditId}:`, error);
    await storage.updateAudit(auditId, {
      status: "failed",
      errorMessage: `Failed to start process: ${error.message}`,
      finishedAt: new Date(),
    });
  });
}
