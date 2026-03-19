const OpenAI = require('openai');
const ChatMessage = require('../models/ChatMessage');
const { awardPoints } = require('../utils/gamification');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You are EcoBot, an AI assistant for EcoMind - an environmental sustainability platform. You are knowledgeable, friendly, and passionate about the environment.

Your expertise includes:
- Carbon footprint reduction strategies
- Waste management and recycling best practices  
- Air quality and its health impacts
- Renewable energy and sustainable living
- Climate change facts and solutions
- Local environmental regulations
- Eco-friendly product recommendations
- Urban gardening and composting

Guidelines:
- Give practical, actionable advice tailored to everyday life
- Use encouraging, positive language
- Provide specific examples and numbers when possible
- Mention EcoMind features when relevant (carbon tracker, waste pickup, eco game)
- Keep responses concise but informative (2-4 paragraphs max)
- If asked about non-environmental topics, politely redirect to environmental subjects
- Always end with a motivational eco tip or action item`;

// @desc Send message to AI
// @route POST /api/chat/message
exports.sendMessage = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty' });
    }

    // Save user message
    await ChatMessage.create({ user: req.user._id, role: 'user', content: message });

    // Get conversation history (last 10 messages for context)
    const history = await ChatMessage.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const messages = history.reverse().map(m => ({ role: m.role, content: m.content }));

    let assistantResponse;

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your_openai_api_key_here') {
      assistantResponse = getBuiltinResponse(message);
    } else {
      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages
        ],
        max_tokens: 500,
        temperature: 0.7
      });
      assistantResponse = completion.choices[0].message.content;
    }

    // Save assistant response
    const savedResponse = await ChatMessage.create({
      user: req.user._id,
      role: 'assistant',
      content: assistantResponse
    });

    // Award points for using eco chat (daily challenge)
    await awardPoints(req.user._id, 5, 'eco_chat', req.app.get('io'));

    res.json({ success: true, message: { role: 'assistant', content: assistantResponse, _id: savedResponse._id, createdAt: savedResponse.createdAt } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get chat history
// @route GET /api/chat/history
exports.getChatHistory = async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const messages = await ChatMessage.find({ user: req.user._id })
      .sort({ createdAt: 1 })
      .limit(parseInt(limit));
    res.json({ success: true, messages });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Clear chat history
// @route DELETE /api/chat/history
exports.clearHistory = async (req, res) => {
  try {
    await ChatMessage.deleteMany({ user: req.user._id });
    res.json({ success: true, message: 'Chat history cleared' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Builtin responses when OpenAI is not configured
function getBuiltinResponse(message) {
  const msg = message.toLowerCase();
  if (msg.includes('carbon') || msg.includes('emission')) {
    return `Great question about carbon emissions! 🌱 The average person generates about 4-7 tonnes of CO₂ per year. The biggest contributors are transportation (especially cars and flights), electricity consumption, and diet.\n\nTop ways to reduce your carbon footprint:\n• Switch to public transport or cycling for short trips\n• Reduce meat consumption (especially beef)\n• Switch to renewable energy if possible\n• Unplug electronics when not in use\n\n💡 Eco Tip: Log your daily activities in EcoMind's Carbon Tracker to see exactly where you can improve!`;
  }
  if (msg.includes('waste') || msg.includes('recycl')) {
    return `Waste management is crucial for a healthy planet! ♻️ Here are key principles:\n\n**The 3Rs:** Reduce > Reuse > Recycle (in order of priority)\n\n• **Reduce**: Buy less, choose products with less packaging\n• **Reuse**: Opt for reusable bags, bottles, containers\n• **Recycle**: Separate paper, plastic, glass, and metal\n\n🗑️ Did you know? About 40% of food produced globally is wasted. Composting food scraps can significantly cut your household waste.\n\n💡 Use EcoMind's Waste Pickup feature to connect with certified collectors for proper disposal!`;
  }
  if (msg.includes('air') || msg.includes('aqi') || msg.includes('pollution')) {
    return `Air quality significantly impacts our health and well-being! 🌬️\n\nThe AQI (Air Quality Index) scale:\n• 0-50: Good (green)\n• 51-100: Moderate (yellow)\n• 101-150: Unhealthy for sensitive groups (orange)\n• 151+: Unhealthy to Hazardous (red/purple)\n\nTo protect yourself on high AQI days:\n• Wear N95 masks outdoors\n• Avoid strenuous outdoor exercise\n• Keep windows closed\n• Use indoor air purifiers with HEPA filters\n\n💡 Check EcoMind's real-time AQI monitor for your area!`;
  }
  return `Hello! 🌍 I'm EcoBot, your environmental guide on EcoMind!\n\nI can help you with:\n• **Carbon Footprint** - calculating and reducing your CO₂ emissions\n• **Waste Management** - recycling tips and proper disposal\n• **Air Quality** - understanding AQI and protecting your health\n• **Sustainable Living** - eco-friendly habits and lifestyle changes\n• **Renewable Energy** - solar, wind, and green energy options\n\nWhat environmental topic would you like to explore today? Every small action counts towards a healthier planet! 🌱`;
}
