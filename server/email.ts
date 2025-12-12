import nodemailer from "nodemailer";
import type { Lead } from "@shared/schema";

const transporter = nodemailer.createTransport({
  host: "mail.smtp2go.com",
  port: 2525,
  secure: false,
  auth: {
    user: process.env.SMTP2GO_USERNAME,
    pass: process.env.SMTP2GO_PASSWORD,
  },
});

export async function sendLeadNotification(lead: Lead): Promise<boolean> {
  const notificationEmail = process.env.NOTIFICATION_EMAIL;
  
  if (!notificationEmail || !process.env.SMTP2GO_USERNAME || !process.env.SMTP2GO_PASSWORD) {
    console.log("Email notifications not configured - skipping");
    return false;
  }

  const revenueDisplay = lead.currentRevenue 
    ? `$${(lead.currentRevenue / 1000000).toFixed(1)}M` 
    : "Not provided";

  const simulationInfo = lead.simulationSnapshot 
    ? `
Simulation Results:
- Growth Potential: ${lead.simulationSnapshot.effectiveGrowthPercentage?.toFixed(1)}%
- Optimized Revenue: $${((lead.simulationSnapshot.optimizedRevenue || 0) / 1000000).toFixed(1)}M
- Money Left on Table: $${((lead.simulationSnapshot.moneyLeftOnTable || 0) / 1000000).toFixed(1)}M
    `
    : "No simulation data";

  // Use notification email as sender (must be verified in SMTP2Go)
  const senderEmail = notificationEmail;

  try {
    await transporter.sendMail({
      from: `"Blueprint.AI" <${senderEmail}>`,
      to: notificationEmail,
      subject: `New Lead: ${lead.name} from ${lead.company || "Unknown Company"}`,
      text: `
New Audit Request Received!

Contact Information:
- Name: ${lead.name}
- Email: ${lead.email}
- Company: ${lead.company || "Not provided"}
- Phone: ${lead.phone || "Not provided"}
- Current Revenue: ${revenueDisplay}

${simulationInfo}

---
Submitted: ${new Date(lead.createdAt).toLocaleString()}
View in admin: /admin
      `.trim(),
      html: `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #00d4ff;">New Audit Request Received!</h2>
  
  <div style="background: #1a1a2e; padding: 20px; border-radius: 8px; margin: 20px 0;">
    <h3 style="color: #fff; margin-top: 0;">Contact Information</h3>
    <table style="color: #ccc; width: 100%;">
      <tr><td style="padding: 5px 0;"><strong>Name:</strong></td><td>${lead.name}</td></tr>
      <tr><td style="padding: 5px 0;"><strong>Email:</strong></td><td><a href="mailto:${lead.email}" style="color: #00d4ff;">${lead.email}</a></td></tr>
      <tr><td style="padding: 5px 0;"><strong>Company:</strong></td><td>${lead.company || "Not provided"}</td></tr>
      <tr><td style="padding: 5px 0;"><strong>Phone:</strong></td><td>${lead.phone || "Not provided"}</td></tr>
      <tr><td style="padding: 5px 0;"><strong>Current Revenue:</strong></td><td>${revenueDisplay}</td></tr>
    </table>
  </div>
  
  ${lead.simulationSnapshot ? `
  <div style="background: #0d2818; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #00d4ff;">
    <h3 style="color: #00d4ff; margin-top: 0;">Simulation Results</h3>
    <table style="color: #ccc; width: 100%;">
      <tr><td style="padding: 5px 0;"><strong>Growth Potential:</strong></td><td style="color: #00ff88; font-weight: bold;">${lead.simulationSnapshot.effectiveGrowthPercentage?.toFixed(1)}%</td></tr>
      <tr><td style="padding: 5px 0;"><strong>Optimized Revenue:</strong></td><td>$${((lead.simulationSnapshot.optimizedRevenue || 0) / 1000000).toFixed(1)}M</td></tr>
      <tr><td style="padding: 5px 0;"><strong>Money Left on Table:</strong></td><td style="color: #ff6b6b;">$${((lead.simulationSnapshot.moneyLeftOnTable || 0) / 1000000).toFixed(1)}M</td></tr>
    </table>
  </div>
  ` : ""}
  
  <p style="color: #888; font-size: 12px;">
    Submitted: ${new Date(lead.createdAt).toLocaleString()}<br>
    <a href="/admin" style="color: #00d4ff;">View in Admin Dashboard</a>
  </p>
</div>
      `.trim(),
    });

    console.log(`Lead notification email sent for ${lead.email}`);
    return true;
  } catch (error) {
    console.error("Failed to send lead notification email:", error);
    return false;
  }
}
