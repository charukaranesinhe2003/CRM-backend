const { PrismaClient } = require('@prisma/client');
const axios = require('axios');

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://crm_user:crm_password@postgres:5432/crm_db?schema=unified_inbox',
    },
  },
});

async function runSimulation() {
  try {
    console.log('--- Starting AI Auto-Reply Simulation ---');

    // 1. Create a User and a mocked SocialAccount with AI Enabled
    const user = await prisma.user.upsert({
      where: { email: 'test@ai.com' },
      update: {},
      create: { email: 'test@ai.com', name: 'AI Tester', role: 'admin' },
    });

    const pageId = 'mock_fb_page_123';
    const customerId = 'mock_customer_456';

    const account = await prisma.socialAccount.upsert({
      where: { platform_platformId: { platform: 'facebook', platformId: pageId } },
      update: {
        aiAutoReplyEnabled: true,
        aiAutoReplyPrompt: 'Act as a super friendly agent for CRM Inc. Keep it very short.',
        isActive: true,
      },
      create: {
        userId: user.id,
        platform: 'facebook',
        platformId: pageId,
        platformName: 'CRM Inc Mock Page',
        accessToken: 'mock_token',
        isActive: true,
        aiAutoReplyEnabled: true,
        aiAutoReplyPrompt: 'Act as a super friendly agent for CRM Inc. Keep it very short.',
      },
    });
    console.log('✅ Created mock SocialAccount with AI Auto-Reply enabled.');

    // 2. Clear out any previous conversations for this mock so we start fresh
    await prisma.message.deleteMany({
      where: { sentBy: { platformId: pageId } }
    }).catch(() => {});
    await prisma.conversation.deleteMany({
      where: { socialAccountId: account.id }
    }).catch(() => {});

    // 3. Fire the simulated Webhook!
    const webhookPayload = {
      object: 'page',
      entry: [
        {
          id: pageId,
          time: Date.now(),
          messaging: [
            {
              sender: { id: customerId },
              recipient: { id: pageId },
              timestamp: Date.now(),
              message: { text: 'Hello! I need some help with my account.' },
            },
          ],
        },
      ],
    };

    console.log('📨 Sending simulated Facebook webhook to backend...');
    await axios.post('http://localhost:3010/webhooks/meta', webhookPayload);
    console.log('✅ Webhook accepted.');

    // 4. Wait for the async AI generation to process
    console.log('⏳ Waiting 3 seconds for AI to generate and save reply...');
    await new Promise((resolve) => setTimeout(resolve, 3000));

    // 5. Verify the results in the DB
    const conversation = await prisma.conversation.findFirst({
      where: { socialAccountId: account.id },
      include: {
        messages: {
          orderBy: { sentAt: 'asc' }
        }
      }
    });

    if (!conversation) {
      console.log('❌ FAILED: Conversation was not created.');
      return;
    }

    console.log(`\n--- Conversation Found (ID: ${conversation.id}) ---`);
    for (const msg of conversation.messages) {
      const sender = msg.senderType === 'customer' ? 'Customer' : 'AI Agent';
      console.log(`[${sender}] -> ${msg.content}`);
    }

    const aiMessages = conversation.messages.filter(m => m.senderType === 'agent');
    if (aiMessages.length > 0) {
      console.log('\n✅ SUCCESS: AI Auto-Reply was successfully generated and saved!');
    } else {
      console.log('\n❌ FAILED: No AI reply was found in the conversation.');
    }

  } catch (err) {
    console.error('Error during simulation:', err);
  } finally {
    await prisma.$disconnect();
  }
}

runSimulation();
