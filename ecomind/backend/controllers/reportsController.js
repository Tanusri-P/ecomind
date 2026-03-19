const PDFDocument = require('pdfkit');
const CarbonEntry = require('../models/CarbonEntry');
const WasteRequest = require('../models/WasteRequest');
const User = require('../models/User');

// @desc Generate monthly eco report as PDF
// @route GET /api/reports/monthly
exports.generateMonthlyReport = async (req, res) => {
  try {
    const { month, year } = req.query;
    const now = new Date();
    const targetMonth = month ? parseInt(month) - 1 : now.getMonth();
    const targetYear = year ? parseInt(year) : now.getFullYear();

    const startDate = new Date(targetYear, targetMonth, 1);
    const endDate = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59);

    const [carbonEntries, wasteRequests, user] = await Promise.all([
      CarbonEntry.find({ user: req.user._id, date: { $gte: startDate, $lte: endDate } }),
      WasteRequest.find({ user: req.user._id, createdAt: { $gte: startDate, $lte: endDate } }),
      User.findById(req.user._id).select('-password')
    ]);

    const totalEmissions = carbonEntries.reduce((s, e) => s + e.emissions.total, 0);
    const avgEcoScore = carbonEntries.length
      ? Math.round(carbonEntries.reduce((s, e) => s + e.ecoScore, 0) / carbonEntries.length)
      : 0;
    const completedPickups = wasteRequests.filter(r => r.status === 'completed').length;
    const monthName = startDate.toLocaleString('default', { month: 'long' });

    // Generate PDF
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=EcoMind_Report_${monthName}_${targetYear}.pdf`);
    doc.pipe(res);

    // Header
    doc.rect(0, 0, doc.page.width, 100).fill('#1a472a');
    doc.fillColor('#ffffff').fontSize(28).font('Helvetica-Bold').text('🌱 EcoMind', 50, 30);
    doc.fontSize(14).font('Helvetica').text(`Monthly Eco Report - ${monthName} ${targetYear}`, 50, 65);

    // User info
    doc.fillColor('#333333').fontSize(12).font('Helvetica-Bold').text(`Report for: ${user.name}`, 50, 120);
    doc.font('Helvetica').text(`Level: ${user.level} | Eco Points: ${user.ecoPoints}`, 50, 140);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 50, 160);

    doc.moveTo(50, 185).lineTo(doc.page.width - 50, 185).stroke('#cccccc');

    // Summary stats
    doc.fillColor('#1a472a').fontSize(16).font('Helvetica-Bold').text('Summary', 50, 200);

    const stats = [
      { label: 'Carbon Entries Logged', value: carbonEntries.length.toString() },
      { label: 'Total CO₂ Emissions', value: `${totalEmissions.toFixed(2)} kg` },
      { label: 'Average Eco Score', value: `${avgEcoScore}/100` },
      { label: 'Waste Pickup Requests', value: wasteRequests.length.toString() },
      { label: 'Completed Pickups', value: completedPickups.toString() },
      { label: 'Points Earned This Month', value: `${carbonEntries.length * 25 + completedPickups * 100}` }
    ];

    let yPos = 230;
    stats.forEach((stat, i) => {
      const xPos = i % 2 === 0 ? 50 : 310;
      if (i % 2 === 0 && i > 0) yPos += 60;
      doc.rect(xPos, yPos, 240, 50).fill(i % 2 === 0 ? '#f0f7f0' : '#e8f5e9').stroke('#c8e6c9');
      doc.fillColor('#2e7d32').fontSize(10).font('Helvetica').text(stat.label, xPos + 10, yPos + 8);
      doc.fillColor('#1a472a').fontSize(18).font('Helvetica-Bold').text(stat.value, xPos + 10, yPos + 24);
    });
    yPos += 80;

    // Carbon breakdown
    if (carbonEntries.length > 0) {
      doc.moveTo(50, yPos).lineTo(doc.page.width - 50, yPos).stroke('#cccccc');
      yPos += 15;
      doc.fillColor('#1a472a').fontSize(16).font('Helvetica-Bold').text('Carbon Footprint Breakdown', 50, yPos);
      yPos += 25;

      const breakdown = {
        Travel: carbonEntries.reduce((s, e) => s + e.emissions.travel, 0),
        Electricity: carbonEntries.reduce((s, e) => s + e.emissions.electricity, 0),
        Food: carbonEntries.reduce((s, e) => s + e.emissions.food, 0),
        Shopping: carbonEntries.reduce((s, e) => s + e.emissions.shopping, 0)
      };

      Object.entries(breakdown).forEach(([cat, val]) => {
        const percent = totalEmissions > 0 ? (val / totalEmissions * 100).toFixed(1) : 0;
        const barWidth = totalEmissions > 0 ? (val / totalEmissions) * 400 : 0;
        doc.fillColor('#555').fontSize(10).font('Helvetica').text(`${cat}: ${val.toFixed(2)} kg (${percent}%)`, 50, yPos);
        yPos += 15;
        doc.rect(50, yPos, barWidth, 12).fill('#4caf50');
        doc.rect(50 + barWidth, yPos, 400 - barWidth, 12).fill('#e0e0e0');
        yPos += 25;
      });
    }

    // Eco Tips
    yPos += 10;
    doc.moveTo(50, yPos).lineTo(doc.page.width - 50, yPos).stroke('#cccccc');
    yPos += 15;
    doc.fillColor('#1a472a').fontSize(16).font('Helvetica-Bold').text('Personalized Eco Tips', 50, yPos);
    yPos += 25;

    const tips = [
      '🌱 Try to reduce car usage by 10% next month',
      '💡 Switch to LED lighting throughout your home',
      '🥗 Try 2 plant-based meals per week',
      '♻️ Set up a home recycling system for paper, plastic, and glass',
      '🚶 Walk or cycle for trips under 2km'
    ];

    tips.forEach(tip => {
      doc.fillColor('#333').fontSize(11).font('Helvetica').text(tip, 60, yPos, { width: 480 });
      yPos += 20;
    });

    // Footer
    const footerY = doc.page.height - 60;
    doc.rect(0, footerY, doc.page.width, 60).fill('#1a472a');
    doc.fillColor('#ffffff').fontSize(10).font('Helvetica')
      .text('Generated by EcoMind • Empowering Sustainable Living', 50, footerY + 20, { align: 'center', width: doc.page.width - 100 })
      .text('Together, we can make a difference 🌍', 50, footerY + 35, { align: 'center', width: doc.page.width - 100 });

    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get report summary (JSON)
// @route GET /api/reports/summary
exports.getReportSummary = async (req, res) => {
  try {
    const { month, year } = req.query;
    const now = new Date();
    const targetMonth = month ? parseInt(month) - 1 : now.getMonth();
    const targetYear = year ? parseInt(year) : now.getFullYear();
    const startDate = new Date(targetYear, targetMonth, 1);
    const endDate = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59);

    const [carbonEntries, wasteRequests] = await Promise.all([
      CarbonEntry.find({ user: req.user._id, date: { $gte: startDate, $lte: endDate } }),
      WasteRequest.find({ user: req.user._id, createdAt: { $gte: startDate, $lte: endDate } })
    ]);

    const totalEmissions = carbonEntries.reduce((s, e) => s + e.emissions.total, 0);
    res.json({
      success: true,
      summary: {
        month: targetMonth + 1,
        year: targetYear,
        carbonEntries: carbonEntries.length,
        totalEmissions: Math.round(totalEmissions * 100) / 100,
        avgEcoScore: carbonEntries.length ? Math.round(carbonEntries.reduce((s, e) => s + e.ecoScore, 0) / carbonEntries.length) : 0,
        wasteRequests: wasteRequests.length,
        completedPickups: wasteRequests.filter(r => r.status === 'completed').length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
