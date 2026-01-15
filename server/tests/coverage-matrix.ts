/**
 * Coverage Matrix Generator
 * 
 * Generates a matrix showing automated vs manual features per sector
 * Output includes:
 * - Per-sector breakdown of T1/T2/T3 features
 * - Detection coverage statistics
 * - Automation percentage per sector
 */

import { db } from '../db';
import { masterSectors, masterFeatures } from '@shared/schema';
import { eq } from 'drizzle-orm';

interface SectorCoverage {
  sectorId: number;
  sectorName: string;
  totalFeatures: number;
  t1Auto: number;
  t2Flag: number;
  t3Human: number;
  automationPercent: number;
  fullyAutomatedPercent: number;
}

interface CoverageMatrix {
  generatedAt: string;
  totalSectors: number;
  totalFeatures: number;
  overallAutomation: {
    t1Auto: number;
    t2Flag: number;
    t3Human: number;
    automationPercent: number;
  };
  sectors: SectorCoverage[];
}

async function generateCoverageMatrix(): Promise<CoverageMatrix> {
  console.log('=== Generating Coverage Matrix ===\n');
  
  // Fetch all sectors and features
  const sectors = await db.select().from(masterSectors);
  const features = await db.select().from(masterFeatures);
  
  console.log(`Found ${sectors.length} sectors and ${features.length} features\n`);
  
  // Group features by sector
  const featuresBySector: Record<number, typeof features> = {};
  for (const feature of features) {
    const sectorId = feature.sectorId;
    if (!featuresBySector[sectorId]) {
      featuresBySector[sectorId] = [];
    }
    featuresBySector[sectorId].push(feature);
  }
  
  // Calculate per-sector coverage
  const sectorCoverage: SectorCoverage[] = [];
  
  for (const sector of sectors) {
    const sectorFeatures = featuresBySector[sector.id] || [];
    
    const t1Auto = sectorFeatures.filter(f => f.tier === 'T1-AUTO').length;
    const t2Flag = sectorFeatures.filter(f => f.tier === 'T2-FLAG').length;
    const t3Human = sectorFeatures.filter(f => f.tier === 'T3-HUMAN').length;
    const total = sectorFeatures.length;
    
    sectorCoverage.push({
      sectorId: sector.id,
      sectorName: sector.name,
      totalFeatures: total,
      t1Auto,
      t2Flag,
      t3Human,
      automationPercent: total > 0 ? Math.round(((t1Auto + t2Flag) / total) * 100) : 0,
      fullyAutomatedPercent: total > 0 ? Math.round((t1Auto / total) * 100) : 0
    });
  }
  
  // Sort by sector name
  sectorCoverage.sort((a, b) => a.sectorName.localeCompare(b.sectorName));
  
  // Calculate overall statistics
  const totalT1 = features.filter(f => f.tier === 'T1-AUTO').length;
  const totalT2 = features.filter(f => f.tier === 'T2-FLAG').length;
  const totalT3 = features.filter(f => f.tier === 'T3-HUMAN').length;
  
  const matrix: CoverageMatrix = {
    generatedAt: new Date().toISOString(),
    totalSectors: sectors.length,
    totalFeatures: features.length,
    overallAutomation: {
      t1Auto: totalT1,
      t2Flag: totalT2,
      t3Human: totalT3,
      automationPercent: Math.round(((totalT1 + totalT2) / features.length) * 100)
    },
    sectors: sectorCoverage
  };
  
  return matrix;
}

function printMatrix(matrix: CoverageMatrix): void {
  console.log('=== COVERAGE MATRIX ===\n');
  console.log(`Generated: ${matrix.generatedAt}`);
  console.log(`Total Sectors: ${matrix.totalSectors}`);
  console.log(`Total Features: ${matrix.totalFeatures}`);
  console.log('');
  
  console.log('=== OVERALL AUTOMATION ===');
  console.log(`T1-AUTO (Fully Automated):     ${matrix.overallAutomation.t1Auto} (${Math.round(matrix.overallAutomation.t1Auto / matrix.totalFeatures * 100)}%)`);
  console.log(`T2-FLAG (Auto + Human Review): ${matrix.overallAutomation.t2Flag} (${Math.round(matrix.overallAutomation.t2Flag / matrix.totalFeatures * 100)}%)`);
  console.log(`T3-HUMAN (Manual Only):        ${matrix.overallAutomation.t3Human} (${Math.round(matrix.overallAutomation.t3Human / matrix.totalFeatures * 100)}%)`);
  console.log(`Total Automation Coverage:     ${matrix.overallAutomation.automationPercent}%`);
  console.log('');
  
  console.log('=== PER-SECTOR BREAKDOWN ===');
  console.log('');
  console.log('| Sector | Total | T1-AUTO | T2-FLAG | T3-HUMAN | Auto % |');
  console.log('|--------|-------|---------|---------|----------|--------|');
  
  for (const sector of matrix.sectors) {
    const name = sector.sectorName.padEnd(25).substring(0, 25);
    console.log(`| ${name} | ${sector.totalFeatures.toString().padStart(5)} | ${sector.t1Auto.toString().padStart(7)} | ${sector.t2Flag.toString().padStart(7)} | ${sector.t3Human.toString().padStart(8)} | ${sector.automationPercent.toString().padStart(5)}% |`);
  }
  
  console.log('');
  console.log('Legend:');
  console.log('  T1-AUTO:  Fully automated detection, no human review needed');
  console.log('  T2-FLAG:  Automated detection but requires human verification');
  console.log('  T3-HUMAN: Manual review required, no automation');
  console.log('  Auto %:   Percentage of features with any automation (T1 + T2)');
}

async function main(): Promise<void> {
  try {
    const matrix = await generateCoverageMatrix();
    printMatrix(matrix);
    
    // Also output as JSON for programmatic use
    console.log('\n=== JSON OUTPUT ===');
    console.log(JSON.stringify(matrix, null, 2));
    
  } catch (error) {
    console.error('Error generating coverage matrix:', error);
    process.exit(1);
  }
}

main().then(() => process.exit(0));
