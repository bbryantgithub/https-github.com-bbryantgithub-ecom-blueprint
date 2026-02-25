import { spawn } from "child_process";
import { storage } from "./storage";
import path from "path";
import fs from "fs";

interface AuditFinding {
  feature_id: string;
  name: string;
  sector_id: number;
  sector_name: string;
  passed: boolean;
  score: number;
  max_score: number;
  tier: string;
  details: string;
  evidence: string | object | null; // Can be string or structured object from Python
  screenshot: string | null;
  recommendation: any;
  impact: string;
  detected_tools: string[];
  auto_status: 'detected' | 'not_detected' | 'partial' | 'error' | 'manual_only' | 'pending';
  requires_human: boolean;
  time_to_implement?: string;
  cost?: string;
  priority_score?: number;
  priority_category?: string;
}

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
  findings: AuditFinding[];
  main_screenshot: string | null;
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

  const args = [
    path.join(auditToolPath, "main.py"),
    targetUrl,
    "--format", "json",
  ];
  
  if (mode === "quick") {
    args.push("--quick");
  } else if (mode === "deep") {
    args.push("--deep");
  }

  const TIMEOUT_MS = 10 * 60 * 1000;
  const pythonProcess = spawn("python3", args, {
    cwd: auditToolPath,
    env: { ...process.env }
  });

  let timedOut = false;
  const timeout = setTimeout(async () => {
    timedOut = true;
    console.warn(`Audit ${auditId} Python process timed out after ${TIMEOUT_MS / 1000}s, killing...`);
    pythonProcess.kill('SIGKILL');
    const currentAudit = await storage.getAudit(auditId);
    const hasData = currentAudit && (currentAudit.featuresChecked || 0) > 0;
    if (hasData) {
      console.log(`Audit ${auditId} timed out but has ${currentAudit.featuresChecked} features — marking as completed with warning`);
      await storage.updateAudit(auditId, {
        status: "completed",
        errorMessage: `Completed with timeout — some AI analysis steps may have been skipped`,
        finishedAt: new Date(),
      });
    } else {
      await storage.updateAudit(auditId, {
        status: "failed",
        errorMessage: `Python audit scanner timed out after ${TIMEOUT_MS / 1000}s`,
        finishedAt: new Date(),
      });
    }
  }, TIMEOUT_MS);

  let stdout = "";
  let stderr = "";
  let progressLogs: string[] = [];
  
  const addProgressLog = async (message: string) => {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    const logEntry = `[${timestamp}] ${message}`;
    progressLogs.push(logEntry);
    try {
      const currentAudit = await storage.getAudit(auditId);
      const existingLogs = currentAudit?.progressLogs || [];
      const mergedLogs = [...existingLogs, logEntry];
      progressLogs = mergedLogs;
      await storage.updateAudit(auditId, { progressLogs: mergedLogs });
    } catch (e) {
      console.error(`Failed to update progress log for audit ${auditId}:`, e);
    }
  };
  
  await addProgressLog(`Starting ${mode} audit for ${targetUrl}`);
  await addProgressLog(`Initializing browser automation...`);

  pythonProcess.stdout.on("data", (data) => {
    stdout += data.toString();
    const lines = data.toString().split('\n').filter((l: string) => l.trim());
    for (const line of lines) {
      if (line.includes('Checking sector') || 
          line.includes('Analyzing') || 
          line.includes('Detected') ||
          line.includes('Screenshot') ||
          line.includes('Feature') ||
          line.includes('Completed') ||
          line.includes('Error') ||
          line.includes('Starting')) {
        addProgressLog(line.trim());
      }
    }
  });

  pythonProcess.stderr.on("data", (data) => {
    stderr += data.toString();
    console.error(`Audit ${auditId} stderr:`, data.toString());
    const lines = data.toString().split('\n').filter((l: string) => l.trim());
    for (const line of lines) {
      if (line.includes('[INFO]') || line.includes('[SECTOR]') || line.includes('[FEATURE]')) {
        addProgressLog(line.replace(/\[INFO\]|\[SECTOR\]|\[FEATURE\]/g, '').trim());
      }
    }
  });

  pythonProcess.on("close", async (code) => {
    clearTimeout(timeout);
    try {
      if (code !== 0) {
        if (code === null) {
          await new Promise(r => setTimeout(r, 5000));
          const currentAudit = await storage.getAudit(auditId);
          const hasData = currentAudit && (currentAudit.featuresChecked || 0) > 0;
          const alreadyCompleted = currentAudit && (currentAudit.status === 'completed');
          if (alreadyCompleted) {
            console.log(`Audit ${auditId} process killed (code null) but already completed — ignoring`);
            return;
          }
          if (hasData) {
            console.log(`Audit ${auditId} process killed (code null) but has ${currentAudit.featuresChecked} features — keeping as completed`);
            await addProgressLog(`Process interrupted but audit data preserved (${currentAudit.featuresChecked} features scored)`);
            return;
          }
          const findings = await storage.getAuditFindings(auditId);
          if (findings.length > 0) {
            console.log(`Audit ${auditId} process killed (code null) but has ${findings.length} findings in DB — keeping as running for auto-scoring to finish`);
            await addProgressLog(`Process interrupted but ${findings.length} findings exist — auto-scoring will complete the audit`);
            return;
          }
        }
        await addProgressLog(`Audit failed with exit code ${code}`);
        await storage.updateAudit(auditId, {
          status: "failed",
          errorMessage: stderr || `Process exited with code ${code}`,
          finishedAt: new Date(),
          progressLogs,
        });
        return;
      }
      
      await addProgressLog(`Audit process completed, processing results...`);

      const files = fs.readdirSync(reportsDir)
        .filter(f => f.endsWith('.json'))
        .map(f => ({ name: f, time: fs.statSync(path.join(reportsDir, f)).mtime.getTime() }))
        .sort((a, b) => b.time - a.time);

      if (files.length === 0) {
        throw new Error("No JSON report file found");
      }

      const jsonReportPath = path.join(reportsDir, files[0].name);
      const jsonContent = fs.readFileSync(jsonReportPath, 'utf-8');
      const result = JSON.parse(jsonContent);

      await addProgressLog(`Found ${result.features_checked} features, ${result.features_passed} passed`);
      await addProgressLog(`Overall score: ${result.overall_score}% (Grade: ${result.grade})`);
      await addProgressLog(`Audit completed successfully!`);
      
      await storage.updateAudit(auditId, {
        status: "completed",
        overallScore: Math.round(result.overall_score),
        grade: result.grade,
        platform: result.platform,
        region: result.region,
        featuresChecked: result.features_checked,
        featuresPassed: result.features_passed,
        issuesCritical: result.issues_critical,
        issuesWarning: result.issues_warning,
        sectorScores: Object.fromEntries(
          Object.entries(result.sector_scores || {}).map(([k, v]) => [k, Math.round(v as number)])
        ),
        technologies: result.technologies || {},
        topRecommendations: result.top_recommendations || [],
        fullResults: result,
        jsonReportPath: jsonReportPath,
        finishedAt: new Date(),
        progressLogs,
      });

      // Save individual findings to database for manual review
      // Determine initial review status based on auto-scan results:
      // - 'scanned': Auto-scan completed with passed/failed result, ready for review
      // - 'needs_review': Requires human review (T2/T3 tier) or had access issues
      const accessIssueStatuses = ['blocked', 'no_access', 'timeout', 'rate_limited', 'bot_detected', 'dns_error', 'error', 'skipped'];
      
      if (result.findings && Array.isArray(result.findings)) {
        const findingsToInsert = result.findings.map((f: AuditFinding) => {
          const autoStatus = f.auto_status || 'pending';
          const requiresHuman = f.requires_human || f.tier === 'T2-FLAG' || f.tier === 'T3-HUMAN';
          const hasAccessIssue = accessIssueStatuses.includes(autoStatus);
          
          // Set initial status based on scan results using new enum values
          let manualStatus: 'pending' | 'scanned' | 'needs_review' = 'pending';
          if (autoStatus === 'detected' || autoStatus === 'not_detected' || autoStatus === 'partial') {
            manualStatus = requiresHuman ? 'needs_review' : 'scanned';
          } else if (autoStatus === 'manual_only' || hasAccessIssue) {
            manualStatus = 'needs_review';
          }
          
          // Serialize evidence to JSON string if it's an object
          let evidenceStr: string | null = null;
          if (f.evidence) {
            evidenceStr = typeof f.evidence === 'object' ? JSON.stringify(f.evidence) : f.evidence;
          }
          
          // Validate screenshot file exists before saving path
          let validatedScreenshotPath: string | null = null;
          if (f.screenshot) {
            try {
              if (fs.existsSync(f.screenshot)) {
                validatedScreenshotPath = f.screenshot;
              } else {
                console.warn(`Screenshot not found: ${f.screenshot}`);
              }
            } catch (e) {
              console.warn(`Error checking screenshot: ${f.screenshot}`);
            }
          }
          
          return {
            auditId: auditId,
            featureId: f.feature_id,
            featureName: f.name,
            sector: f.sector_name || 'Unknown',
            sectorId: f.sector_id,
            passed: f.passed ? 1 : 0,
            score: Math.round(f.score),
            maxScore: Math.round(f.max_score),
            impact: f.impact || 'medium',
            tier: f.tier || 'T1-AUTO',
            details: f.details || null,
            evidence: evidenceStr,
            screenshotPath: validatedScreenshotPath,
            recommendation: f.recommendation ? JSON.stringify(f.recommendation) : null,
            detectedTools: f.detected_tools || [],
            autoStatus: autoStatus,
            manualStatus: manualStatus,
            requiresHuman: requiresHuman ? 1 : 0,
            timeToImplement: f.time_to_implement || 'weeks',
            cost: f.cost || 'medium',
            priorityScore: f.priority_score || 5,
            priorityCategory: f.priority_category || 'should_do',
          };
        });

        try {
          await storage.createAuditFindings(findingsToInsert);
          console.log(`Saved ${findingsToInsert.length} findings for audit ${auditId}`);
        } catch (findingsError) {
          console.error(`Failed to save findings for audit ${auditId}:`, findingsError);
        }
      }

      // Upload screenshots to Object Storage for persistence
      await uploadAuditScreenshots(auditId);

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
    clearTimeout(timeout);
    console.error(`Failed to start audit process for ${auditId}:`, error);
    await storage.updateAudit(auditId, {
      status: "failed",
      errorMessage: `Failed to start process: ${error.message}`,
      finishedAt: new Date(),
    });
  });
}

function parseObjStoragePath(fullPath: string): { bucketName: string; objectName: string } {
  const normalized = fullPath.startsWith("/") ? fullPath : `/${fullPath}`;
  const parts = normalized.split("/");
  if (parts.length < 3) throw new Error("Invalid object storage path");
  return { bucketName: parts[1], objectName: parts.slice(2).join("/") };
}

async function uploadAuditScreenshots(auditId: number): Promise<void> {
  const privateDir = process.env.PRIVATE_OBJECT_DIR;
  if (!privateDir) {
    console.warn("PRIVATE_OBJECT_DIR not set, skipping screenshot upload to Object Storage");
    return;
  }

  try {
    const findings = await storage.getAuditFindings(auditId);
    const findingsWithScreenshots = findings.filter(f => f.screenshotPath && fs.existsSync(f.screenshotPath));

    if (findingsWithScreenshots.length === 0) {
      console.log(`No local screenshots to upload for audit ${auditId}`);
      return;
    }

    const { objectStorageClient } = await import("./replit_integrations/object_storage/objectStorage");

    let uploaded = 0;
    for (const finding of findingsWithScreenshots) {
      try {
        const localPath = finding.screenshotPath!;
        const fileName = path.basename(localPath);
        const objectPath = `${privateDir}/audit-screenshots/${auditId}/${fileName}`;
        const { bucketName, objectName } = parseObjStoragePath(objectPath);
        const bucket = objectStorageClient.bucket(bucketName);
        await bucket.upload(localPath, { destination: objectName });

        await storage.updateAuditFinding(finding.id, {
          screenshotPath: objectPath,
        });
        uploaded++;
      } catch (err) {
        console.error(`Failed to upload screenshot for finding ${finding.id}:`, err);
      }
    }

    console.log(`Uploaded ${uploaded}/${findingsWithScreenshots.length} screenshots to Object Storage for audit ${auditId}`);
  } catch (err) {
    console.error(`Failed to upload audit screenshots for audit ${auditId}:`, err);
  }
}

export async function getScreenshotBuffer(screenshotPath: string): Promise<Buffer | null> {
  if (!screenshotPath) return null;

  if (fs.existsSync(screenshotPath)) {
    return fs.readFileSync(screenshotPath);
  }

  const privateDir = process.env.PRIVATE_OBJECT_DIR;
  if (!privateDir) return null;

  if (screenshotPath.startsWith(privateDir) || screenshotPath.includes("/audit-screenshots/")) {
    try {
      const { objectStorageClient } = await import("./replit_integrations/object_storage/objectStorage");
      const { bucketName, objectName } = parseObjStoragePath(screenshotPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);
      const [exists] = await file.exists();
      if (!exists) return null;
      const [contents] = await file.download();
      return contents;
    } catch (err) {
      console.error(`Failed to fetch screenshot from Object Storage: ${screenshotPath}`, err);
      return null;
    }
  }

  return null;
}

export interface ProgressData {
  completed: number;
  total: number;
  featureId: string;
  status: "passed" | "failed";
  hasEvidence: boolean;
}

export async function runValidationScan(
  targetUrl: string,
  mode: "quick" | "standard" | "deep" = "standard",
  onProgress?: (message: string) => void,
  onFeatureProgress?: (data: ProgressData) => void
): Promise<AuditResult | null> {
  return new Promise((resolve, reject) => {
    const auditToolPath = path.join(process.cwd(), "server", "audit-tool");
    const reportsDir = path.join(auditToolPath, "reports");

    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const args = [
      path.join(auditToolPath, "main.py"),
      targetUrl,
      "--format", "json",
    ];
    
    if (mode === "quick") {
      args.push("--quick");
    } else if (mode === "deep") {
      args.push("--deep");
    }

    onProgress?.(`Starting validation scan for ${targetUrl}...`);

    const pythonProcess = spawn("python3", args, {
      cwd: auditToolPath,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1",
      },
    });

    let outputData = "";
    let errorData = "";

    pythonProcess.stdout.on("data", (data) => {
      const text = data.toString();
      outputData += text;
      
      const lines = text.split("\n");
      for (const line of lines) {
        if (line.startsWith("[PROGRESS]")) {
          const progressMsg = line.replace("[PROGRESS]", "").trim();
          onProgress?.(progressMsg);
          
          // Parse structured progress: "5/522 | CHK-001 | passed | evidence:yes"
          const match = progressMsg.match(/(\d+)\/(\d+) \| ([A-Z]+-\d+) \| (passed|failed) \| evidence:(yes|no)/);
          if (match && onFeatureProgress) {
            onFeatureProgress({
              completed: parseInt(match[1]),
              total: parseInt(match[2]),
              featureId: match[3],
              status: match[4] as "passed" | "failed",
              hasEvidence: match[5] === "yes"
            });
          }
        }
      }
    });

    pythonProcess.stderr.on("data", (data) => {
      errorData += data.toString();
    });

    pythonProcess.on("close", (code) => {
      if (code !== 0) {
        console.error(`Validation scan failed with code ${code}`);
        console.error("Stderr:", errorData);
        reject(new Error(`Scan process exited with code ${code}: ${errorData}`));
        return;
      }

      try {
        // Read from the reports directory (like runAudit does)
        const files = fs.readdirSync(reportsDir)
          .filter(f => f.endsWith('.json'))
          .map(f => ({ name: f, time: fs.statSync(path.join(reportsDir, f)).mtime.getTime() }))
          .sort((a, b) => b.time - a.time);

        let jsonData: AuditResult;

        if (files.length > 0) {
          // Use the most recent JSON report file
          const jsonReportPath = path.join(reportsDir, files[0].name);
          const jsonContent = fs.readFileSync(jsonReportPath, 'utf-8');
          jsonData = JSON.parse(jsonContent);
          onProgress?.(`Read results from ${files[0].name}`);
        } else {
          // Fallback: try parsing from stdout
          const jsonMatch = outputData.match(/```json\n([\s\S]*?)\n```/);
          
          if (jsonMatch && jsonMatch[1]) {
            jsonData = JSON.parse(jsonMatch[1]);
          } else {
            const cleanOutput = outputData.replace(/\[PROGRESS\][^\n]*/g, '').trim();
            const lines = cleanOutput.split('\n');
            const jsonLine = lines.find(l => l.trim().startsWith('{'));
            if (jsonLine) {
              jsonData = JSON.parse(jsonLine);
            } else {
              throw new Error("No JSON output found in reports directory or stdout");
            }
          }
        }
        
        onProgress?.(`Scan completed with ${jsonData.findings?.length || 0} findings`);
        resolve(jsonData);
      } catch (parseError) {
        console.error("Failed to parse validation scan results:", parseError);
        reject(parseError);
      }
    });

    pythonProcess.on("error", (error) => {
      console.error("Failed to start validation scan:", error);
      reject(error);
    });
  });
}
