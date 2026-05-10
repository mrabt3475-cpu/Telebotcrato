const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const Bot = require('../models/Bot');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// Process AI Agent Request
router.post('/process', verifyToken, async (req, res) => {
  try {
    const { botId, userMessage, commandType = 'chat' } = req.body;

    if (!botId || !userMessage) {
      return res.status(400).json({ success: false, error: 'Missing required parameters' });
    }

    const bot = await Bot.findOne({ _id: botId, userId: req.userId });
    if (!bot) {
      return res.status(404).json({ success: false, error: 'Bot not found' });
    }

    const user = await User.findById(req.userId);
    const processingCost = 5; // Credits per request

    if (user.credits < processingCost) {
      return res.status(400).json({ success: false, error: 'Insufficient credits' });
    }

    // Simulate AI processing (in production, call OpenAI/Claude API)
    const botResponse = await generateBotResponse(userMessage, bot.aiSystemPrompt);

    // Deduct credits
    user.credits -= processingCost;
    user.usedCredits += processingCost;
    bot.messagesProcessed += 1;
    await user.save();
    await bot.save();

    // Record transaction
    const transaction = new Transaction({
      userId: req.userId,
      botId: botId,
      type: 'bot_run',
      amount: processingCost,
      status: 'completed',
      description: `AI Agent processing - ${commandType}`,
      balanceBefore: user.credits + processingCost,
      balanceAfter: user.credits
    });
    await transaction.save();

    res.json({
      success: true,
      data: {
        botResponse,
        creditsRemaining: user.credits,
        messagesProcessed: bot.messagesProcessed
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate Bot Response (Simulated - replace with actual AI API)
async function generateBotResponse(userMessage, systemPrompt) {
  // In production, call OpenAI API
  // const response = await openai.createChatCompletion({ ... });

  // For now, return a simulated response
  return {
    success: true,
    message: `I understood your message: "${userMessage}". I'm processing it based on my system prompt: "${systemPrompt}". This is a simulated response.`,
    timestamp: new Date(),
    confidence: Math.random() * 100
  };
}

// Get AI Agent Logs
router.get('/logs/:botId', verifyToken, async (req, res) => {
  try {
    const bot = await Bot.findOne({ _id: req.params.botId, userId: req.userId });
    if (!bot) {
      return res.status(404).json({ success: false, error: 'Bot not found' });
    }

    const transactions = await Transaction.find({
      botId: bot._id,
      type: 'bot_run'
    }).sort({ createdAt: -1 }).limit(50);

    res.json({
      success: true,
      data: {
        botName: bot.botName,
        totalRequests: bot.messagesProcessed,
        recentLogs: transactions
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;